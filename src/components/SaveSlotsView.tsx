import React, { useRef, useState } from 'react';
import { Dices, Download, Palette, Play, Plus, RotateCcw, Save, Upload } from 'lucide-react';
import {
  ASSETS_IMAGES,
  computeStartingPreview,
  DEFAULT_START_PREFERENCES,
  EDUCATION_BACKGROUND_OPTIONS,
  FAMILY_RELATION_OPTIONS,
  formatDatePL,
  formatPLN,
  FRIENDS_RELATION_OPTIONS,
  generateRandomPolishName,
  getEducationOption,
  getExactAge,
  JOBS_CATALOG,
  PARENTS_WEALTH_OPTIONS,
} from '../game/catalog';
import { getNetWorth, getTotalBankDebt, getTotalFamilyDebt } from '../game/engine';
import { STARTING_MOOD_OPTIONS } from '../game/happiness';
import { exportSlotToJson, parseImportedSlotJson } from '../game/storage';
import { THEME_OPTIONS, ThemeId } from '../game/theme';
import {
  CharacterStartPreferences,
  EducationBackgroundId,
  FamilyRelationId,
  FriendsRelationId,
  ParentsWealthId,
  SaveGame,
  SaveSlotsStore,
  SlotId,
  StartingHappinessMood,
} from '../game/types';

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

const QUICK_AGE_PRESETS = [17, 18, 20, 22, 25, 30, 35];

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
}) => {
  const [creatingSlot, setCreatingSlot] = useState<SlotId | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [startingAge, setStartingAge] = useState<number>(17);
  const [education, setEducation] = useState<EducationBackgroundId>(DEFAULT_START_PREFERENCES.education);
  const [familyRelation, setFamilyRelation] = useState<FamilyRelationId>(DEFAULT_START_PREFERENCES.familyRelation);
  const [parentsWealth, setParentsWealth] = useState<ParentsWealthId>(DEFAULT_START_PREFERENCES.parentsWealth);
  const [friendsRelation, setFriendsRelation] = useState<FriendsRelationId>(DEFAULT_START_PREFERENCES.friendsRelation);
  const [startMonthChoice, setStartMonthChoice] = useState<string>('random');
  const [birthMonth, setBirthMonth] = useState(9);
  const [birthDay, setBirthDay] = useState(1);
  const [startingMood, setStartingMood] = useState<StartingHappinessMood>('random');
  const [confirmResetSlot, setConfirmResetSlot] = useState<SlotId | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importTargetSlot, setImportTargetSlot] = useState<SlotId | null>(null);

  const handleStartCreate = (slotId: SlotId) => {
    setCreatingSlot(slotId);
    setFirstName('');
    setLastName('');
    setStartingAge(17);
    setEducation(DEFAULT_START_PREFERENCES.education);
    setFamilyRelation(DEFAULT_START_PREFERENCES.familyRelation);
    setParentsWealth(DEFAULT_START_PREFERENCES.parentsWealth);
    setFriendsRelation(DEFAULT_START_PREFERENCES.friendsRelation);
    setStartMonthChoice('random');
    setBirthMonth(9);
    setBirthDay(1);
    setStartingMood('random');
    setNotice(null);
  };

  const handleAgeChange = (nextAgeRaw: number) => {
    const safeAge = Math.max(17, Math.min(45, Math.round(nextAgeRaw || 17)));
    setStartingAge(safeAge);
    const currentEdu = EDUCATION_BACKGROUND_OPTIONS.find((e) => e.id === education);
    if (currentEdu && safeAge < currentEdu.minAge) {
      setEducation('liceum');
    }
  };

  const handleRandomizeName = () => {
    const generated = generateRandomPolishName();
    setFirstName(generated.firstName);
    setLastName(generated.lastName);
    setNotice(null);
  };

  const currentPreferences: CharacterStartPreferences = {
    education,
    familyRelation,
    parentsWealth,
    friendsRelation,
  };

  const livePreview = computeStartingPreview(startingAge, currentPreferences);

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatingSlot) return;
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
    const safeAge = Math.max(17, Math.min(45, Math.round(startingAge || 17)));
    const parsedStartMonth = startMonthChoice === 'random' ? undefined : Number(startMonthChoice);
    onCreateSlot(
      creatingSlot,
      fullName,
      safeAge,
      currentPreferences,
      parsedStartMonth,
      birthMonth,
      birthDay,
      startingMood
    );
    setCreatingSlot(null);
    setNotice(null);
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

  return (
    <div
      className={
        isFullScreen
          ? 'min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-6 py-10 md:px-12'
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

      <div className={isFullScreen ? 'mx-auto max-w-6xl space-y-10' : 'space-y-8'}>
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isFullScreen
                ? 'Kapitał Życia · Symulator Dorastania, Finansów i Motoryzacji 3D'
                : 'Zarządzanie zapisami · Pamięć przeglądarki (localStorage)'}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {isFullScreen ? 'Wybierz slot i stwórz własną historię od zera' : 'Zapisy gry i 3 niezależne sloty'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Samodzielnie ustaw wiek startowy, ukończoną szkołę, relacje z rodziną, status majątkowy rodziców oraz otoczenie znajomych. Każdy z 3 slotów zapisuje odrębne konto bankowe, auta, nieruchomości i historię życia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onChangeTheme && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
                <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTheme(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      theme === opt.id
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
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
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Zapisz teraz
              </button>
            )}
          </div>
        </div>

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
            const eduLabel = getEducationOption(save.startPreferences?.education).shortLabel;
            const statusText = save.inSchool
              ? `${eduLabel} (klasa ${save.schoolYear}) · śr. ${save.grades.toFixed(2)}`
              : job
                ? job.title
                : `${eduLabel} · szuka pracy`;

            return (
              <div
                key={slotId}
                className={`flex flex-col justify-between rounded-xl border bg-white dark:bg-slate-900 p-6 transition-colors ${
                  isActive
                    ? 'border-slate-900 dark:border-slate-100'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      Slot {slotId} {isActive ? '· Aktywny' : ''}
                    </span>
                    <span className="font-mono tabular-nums">
                      Zapis: {new Date(save.lastSavedAt).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#223747] border border-slate-200 dark:border-slate-700">
                      <img
                        src={ASSETS_IMAGES.playerAvatar}
                        alt={save.playerName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {save.playerName}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {age.years} lat, {age.months} mies. · {formatDatePL(save.currentDate)}
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800 text-sm">
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-slate-500 dark:text-slate-400">Konto w Banku</span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatPLN(typeof save.bankBalance === 'number' ? save.bankBalance : save.balance)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-slate-500 dark:text-slate-400">Gotówka w portfelu</span>
                      <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatPLN(save.cashBalance ?? 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-slate-500 dark:text-slate-400">Majątek netto</span>
                      <span
                        className={`font-mono font-medium tabular-nums ${
                          netWorth >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {formatPLN(netWorth)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-slate-500 dark:text-slate-400">Zadłużenie</span>
                      <span
                        className={`font-mono tabular-nums ${
                          totalDebt > 0 ? 'text-red-600 dark:text-red-400 font-medium' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {formatPLN(totalDebt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2.5 gap-3">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">Status</span>
                      <span className="text-right text-slate-800 dark:text-slate-200 truncate">{statusText}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-2.5">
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
                  Ustaw własne preferencje startowe
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreatingSlot(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Zamknij
              </button>
            </div>

            {/* 01. Wiek startowy i kalendarz */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    01. Od jakiego wieku chcesz zacząć grę?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {startingAge < 18
                      ? 'Start jako nieletni uczeń — szkoła i prace dorywcze, a w 18. urodziny pełne odblokowanie funkcji 18+.'
                      : 'Start jako osoba pełnoletnia (18+) — od razu dostęp do pracy na etacie, zakupu aut, kredytów, giełdy i kasyna.'}
                  </p>
                </div>
                <span className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {startingAge} lat
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {QUICK_AGE_PRESETS.map((presetAge) => (
                  <button
                    key={presetAge}
                    type="button"
                    onClick={() => handleAgeChange(presetAge)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-medium font-mono tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      startingAge === presetAge
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    {presetAge} lat
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="startingAgeInput">
                    Dokładny wiek (17–45 lat)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={17}
                      max={45}
                      value={startingAge}
                      onChange={(e) => handleAgeChange(Number(e.target.value))}
                      className="flex-1 accent-slate-900 dark:accent-emerald-500"
                    />
                    <input
                      id="startingAgeInput"
                      type="number"
                      min={17}
                      max={45}
                      value={startingAge}
                      onChange={(e) => handleAgeChange(Number(e.target.value))}
                      className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="startMonthSelect">
                    Miesiąc startu w grze
                  </label>
                  <select
                    id="startMonthSelect"
                    value={startMonthChoice}
                    onChange={(e) => setStartMonthChoice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="random">Losowy miesiąc</option>
                    {MONTHS_PL.map((m, idx) => (
                      <option key={m} value={String(idx + 1)}>
                        {m} 2026
                      </option>
                    ))}
                  </select>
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
            </section>

            {/* 02. Imię i nazwisko + losowanie */}
            <section className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    02. Imię i nazwisko postaci
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Wpisz własne dane albo wylosuj losowe polskie imię i nazwisko jednym kliknięciem.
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

            {/* 03. Szkoła / wykształcenie */}
            <section className="space-y-3 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  03. {startingAge <= 18 ? 'Do jakiej szkoły chodzisz / co ukończyłeś?' : 'Jaką szkołę ukończyłeś?'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Wpływa na wiedzę startową, wiarygodność BIK oraz dodatek do wypłat na pełnym etacie.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {EDUCATION_BACKGROUND_OPTIONS.map((opt) => {
                  const locked = startingAge < opt.minAge;
                  const selected = education === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={locked}
                      onClick={() => setEducation(opt.id)}
                      className={`text-left rounded-xl border p-4 transition-colors ${
                        locked
                          ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 opacity-50 cursor-not-allowed'
                          : selected
                            ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800 cursor-pointer'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">{opt.label}</p>
                        {locked && (
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                            Od {opt.minAge} lat
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{opt.subtitle}</p>
                      <p className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                        Wiedza baza: {opt.knowledgeBase} · Premia etat: +{opt.salaryBonusPct}%
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 04. Relacje rodzinne */}
            <section className="space-y-3 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  04. Relacje rodzinne
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Decyduje o zaufaniu rodziców, tonie ich wiadomości na czacie i gotowości do pożyczek rodzinnych.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {FAMILY_RELATION_OPTIONS.map((opt) => {
                  const selected = familyRelation === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFamilyRelation(opt.id)}
                      className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">{opt.label}</p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{opt.subtitle}</p>
                      <p className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                        Zaufanie: {opt.trustBase}/100 · Stres: {opt.stressDelta >= 0 ? `+${opt.stressDelta}` : opt.stressDelta}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 05. Status majątkowy u rodziców */}
            <section className="space-y-3 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  05. Status majątkowy u rodziców
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Określa zamożność domu rodzinnego — wpływa na kapitał startowy i limit pomocy od rodziny.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PARENTS_WEALTH_OPTIONS.map((opt) => {
                  const selected = parentsWealth === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setParentsWealth(opt.id)}
                      className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">{opt.label}</p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{opt.subtitle}</p>
                      <p className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                        Baza start: {formatPLN(opt.startingCashBase)} · Limit pożyczki: {formatPLN(opt.maxFamilyLoanBase)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 06. Relacje ze znajomymi */}
            <section className="space-y-3 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  06. Relacje ze znajomymi
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Kształtuje efekty spotkań na mieście, komentarze i zasięgi na Instagramie oraz możliwość proszenia znajomych o BLIK.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {FRIENDS_RELATION_OPTIONS.map((opt) => {
                  const selected = friendsRelation === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFriendsRelation(opt.id)}
                      className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">{opt.label}</p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{opt.subtitle}</p>
                      <p className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                        IG start: {opt.initialFollowers} obs. · BLIK znajomi: {opt.blikAllowed ? 'Tak' : 'Brak'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 07. Początkowe samopoczucie */}
            <section className="space-y-3 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  07. Początkowe samopoczucie / Szczęście
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {STARTING_MOOD_OPTIONS.map((opt) => {
                  const selected = startingMood === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setStartingMood(opt.id)}
                      className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                        selected
                          ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-base">{opt.emoji}</span>
                        {opt.initialValue !== null && (
                          <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                            {opt.initialValue}%
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {opt.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                        {opt.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Live Computed Starting Summary */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Podsumowanie parametrów startowych (wyliczone z Twoich wyborów)
              </p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 text-xs">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Kapitał na start</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatPLN(livePreview.startingCash)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Wiedza</p>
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

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCreatingSlot(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Anuluj
              </button>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 dark:bg-slate-100 px-5 py-2.5 text-sm font-medium text-white dark:text-slate-900 hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                Stwórz postać ({startingAge} lat) i zacznij grę
              </button>
            </div>
          </form>
        )}

        {/* Footer Info */}
        <div className="border-t border-slate-200 dark:border-slate-800 pt-6 grid grid-cols-1 gap-4 md:grid-cols-3 text-xs text-slate-600 dark:text-slate-400">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Pełna swoboda startu</p>
            <p>
              Zamiast gotowych szablonów sam składasz swoją historię: od 17-latka bez grosza i bez znajomych po 30-letniego absolwenta z zamożnej rodziny.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Realny wpływ na rozgrywkę</p>
            <p>
              Wykształcenie podnosi zarobki na etacie, status rodziców kształtuje wsparcie i rozmowy AI, a znajomi wpływają na spotkania, BLIK i Instagram.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Smartfon & Garaż 3D</p>
            <p>
              Bank, połączenia i czaty AI, OLX, przeglądarka salonów i Sklep GSM działają w wyskakującym smartfonie. Kolekcjonuj i konfiguruj auta w 3D.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
