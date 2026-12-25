import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  FastForward,
  GraduationCap,
  Heart,
  MapPin,
  MessageSquare,
  NotebookPen,
  Play,
  Search,
  SkipForward,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  formatExactAgePL,
  formatGameTime,
  formatShortDatePL,
  getExactAge,
  getFriendsRelationOption,
} from '../game/catalog';
import {
  completeSchoolLesson,
  choosePrimaryOnlyEducation,
  enrollInSecondarySchool,
  interactWithSchoolFriend,
  interactWithSchoolPeer,
  meetNewSchoolPeer,
  previewSchoolTimeSkip,
  SchoolTimeSkipSelection,
  skipSchoolLesson,
  skipSchoolTime,
  toggleContinueSchoolAfter18,
} from '../game/engine';
import {
  getClassmateDialogue,
  getDailySchoolSchedule,
  getNormalizedSchoolSchedule,
  getNormalizedSchoolSocial,
  getSchoolAttitudeLabel,
  getSecondaryProgramsByTrack,
  getSecondarySchoolProgramById,
  LESSON_DURATION_MINUTES,
  MAX_DAILY_LESSONS,
  MAX_DAILY_SKIPPED_LESSONS,
  SCHOOL_CLASSMATES,
  SCHOOL_ROOMS,
  SchoolLessonSlot,
  SchoolRoomId,
  SECONDARY_SCHOOL_PROGRAMS,
  SECONDARY_SCHOOL_TRACKS,
} from '../game/school';
import { SaveGame, SchoolPeerGender, SecondarySchoolTrackId } from '../game/types';

interface SchoolInteriorModalProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onClose: () => void;
  initialOpenPicker?: boolean;
}

type SchoolModalTab = 'schedule' | 'friends' | 'secretariat';

export const SchoolInteriorModal: React.FC<SchoolInteriorModalProps> = ({
  save,
  onUpdateSave,
  onClose,
  initialOpenPicker = false,
}) => {
  const [activeTab, setActiveTab] = useState<SchoolModalTab>('schedule');
  const [manualPickerOpen, setManualPickerOpen] = useState<boolean>(initialOpenPicker);
  const [currentRoomId, setCurrentRoomId] = useState<SchoolRoomId>('hallway');
  const [activeLesson, setActiveLesson] = useState<SchoolLessonSlot | null>(null);
  const [lessonElapsedMin, setLessonElapsedMin] = useState<number>(0);
  const [lessonApproach, setLessonApproach] = useState<'active' | 'notes' | 'calm'>('active');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<{ name: string; text: string } | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<SecondarySchoolTrackId>(
    save.secondarySchoolTrack || 'technikum'
  );
  const [selectedProgramId, setSelectedProgramId] = useState<string>(
    save.secondarySchoolProgramId || 'tech_informatyk'
  );
  const [programSearch, setProgramSearch] = useState<string>('');
  const [skipSelection, setSkipSelection] = useState<SchoolTimeSkipSelection>(6);
  const [customMonths, setCustomMonths] = useState<number>(6);

  const age = getExactAge(save.birthDate, save.currentDate);
  const exactAgeLabel = formatExactAgePL(save.birthDate, save.currentDate);
  const isAdult = age.years >= 18;
  const isPrimarySchool = save.schoolTypeId === 'primary';
  const friendsRelOpt = getFriendsRelationOption(save.startPreferences?.friendsRelation);
  const isRecruitmentPending = Boolean(save.schoolEnrollmentPending || manualPickerOpen);
  const activeProgram = useMemo(
    () => getSecondarySchoolProgramById(save.secondarySchoolProgramId),
    [save.secondarySchoolProgramId]
  );
  const targetDurationYears = isPrimarySchool
    ? 8
    : save.secondarySchoolDurationYears ?? activeProgram?.durationYears ?? 4;
  const skipPreview = useMemo(
    () => previewSchoolTimeSkip(save, skipSelection),
    [save, skipSelection]
  );

  const schedule = useMemo(
    () => getDailySchoolSchedule(save.currentDate, save.secondarySchoolProgramId),
    [save.currentDate, save.secondarySchoolProgramId]
  );
  const schedState = useMemo(() => getNormalizedSchoolSchedule(save), [save]);
  const schoolSocial = useMemo(() => getNormalizedSchoolSocial(save), [save]);
  const activeSchoolPartner = useMemo(
    () => schoolSocial.peers.find((p) => p.id === schoolSocial.activePartnerId) || null,
    [schoolSocial]
  );

  const completedCount = schedState.completedLessonIds.length;
  const skippedCount = schedState.skippedLessonIds.length;
  const remainingSkips = Math.max(0, MAX_DAILY_SKIPPED_LESSONS - skippedCount);
  const totalProcessedToday = completedCount + skippedCount;

  const currentRoom = useMemo(
    () => SCHOOL_ROOMS.find((r) => r.id === currentRoomId) || SCHOOL_ROOMS[0],
    [currentRoomId]
  );

  // Room's scheduled lesson today (if viewing a classroom)
  const roomLesson = useMemo(
    () => schedule.find((l) => l.roomId === currentRoomId) || null,
    [schedule, currentRoomId]
  );

  const topCar = useMemo(
    () => [...(save.ownedCars || [])].sort((a, b) => (b.currentValue || 0) - (a.currentValue || 0))[0] || null,
    [save.ownedCars]
  );

  // Live 45-minute animated classroom lesson ticker (~9 seconds real-time = 45 lesson minutes, or instant finish button)
  useEffect(() => {
    if (!activeLesson) return;
    if (lessonElapsedMin >= LESSON_DURATION_MINUTES) {
      const res = completeSchoolLesson(save, activeLesson.id, lessonApproach);
      setActiveLesson(null);
      setLessonElapsedMin(0);
      if (res.error) {
        setFeedback({ type: 'err', text: res.error });
      } else {
        onUpdateSave(res.nextState);
        setFeedback({ type: 'ok', text: res.message });
      }
      return;
    }

    const timer = window.setInterval(() => {
      setLessonElapsedMin((prev) => Math.min(LESSON_DURATION_MINUTES, prev + 1));
    }, 200);
    return () => window.clearInterval(timer);
  }, [activeLesson, lessonElapsedMin, lessonApproach, onUpdateSave, save]);

  const handleStartLesson = (slot: SchoolLessonSlot) => {
    if (!save.inSchool) {
      setActiveTab('secretariat');
      setCurrentRoomId('secretariat');
      setFeedback({
        type: 'err',
        text: 'Nie jesteś obecnie zapisany do szkoły. Włącz kontynuację nauki (18+) w Sekretariacie, aby wejść na lekcję.',
      });
      return;
    }
    if (activeLesson) return;
    setCurrentRoomId(slot.roomId);
    setActiveTab('schedule');
    setLessonElapsedMin(0);
    setActiveLesson(slot);
    setFeedback(null);
  };

  const handleFinishLessonNow = () => {
    if (!activeLesson) return;
    const res = completeSchoolLesson(save, activeLesson.id, lessonApproach);
    setActiveLesson(null);
    setLessonElapsedMin(0);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      onUpdateSave(res.nextState);
      setFeedback({ type: 'ok', text: res.message });
    }
  };

  const handleSkipLesson = (slot: SchoolLessonSlot) => {
    if (activeLesson) return;
    const res = skipSchoolLesson(save, slot.id);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  const handleToggleEnrollment = (enroll: boolean) => {
    if (activeLesson) return;
    const res = toggleContinueSchoolAfter18(save, enroll);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  const handleSkipSchoolTime = () => {
    if (activeLesson) return;
    const res = skipSchoolTime(save, skipSelection);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
  };

  const handleFriendAction = (friendId: string, action: 'chat' | 'notes' | 'car_flex') => {
    const res = interactWithSchoolFriend(save, friendId, action);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    const mate = SCHOOL_CLASSMATES.find((m) => m.id === friendId);
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
    if (mate) {
      setActiveDialogue({ name: `${mate.name} (${mate.nickname})`, text: res.dialogue });
    }
  };

  const handleMeetNewPeer = (preferredGender?: SchoolPeerGender) => {
    const res = meetNewSchoolPeer(save, preferredGender);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
    if (res.peer) {
      setActiveDialogue({
        name: `${res.peer.name} (${res.peer.classLabel})`,
        text: `„Cześć! Jestem ${res.peer.name.split(' ')[0]}, miło Cię poznać! Chodzę do ${res.peer.classLabel}, a po szkole kręci mnie ${res.peer.hobby}.”`,
      });
    }
  };

  const handlePeerAction = (
    peerId: string,
    action: 'chat' | 'hangout' | 'notes' | 'flirt' | 'ask_relationship' | 'date_school' | 'breakup'
  ) => {
    const res = interactWithSchoolPeer(save, peerId, action);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
      if (res.dialogue) {
        const p = schoolSocial.peers.find((x) => x.id === peerId);
        if (p) setActiveDialogue({ name: p.name, text: res.dialogue });
      }
      return;
    }
    const p = schoolSocial.peers.find((x) => x.id === peerId);
    onUpdateSave(res.nextState);
    setFeedback({ type: 'ok', text: res.message });
    if (p && res.dialogue) {
      setActiveDialogue({ name: `${p.name} (${p.classLabel})`, text: res.dialogue });
    }
  };

  const displayedBoardLines = activeLesson
    ? activeLesson.boardLines
    : roomLesson
      ? roomLesson.boardLines
      : [
          'Harmonogram dnia: 5 lekcji × 45 minut (08:00 – 12:30)',
          'Dozwolone maksymalnie 1 pominięcie lekcji dziennie',
          'Kontynuacja nauki po 18-tce dostępna w Sekretariacie',
        ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-5">
      <div className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 text-slate-100 shadow-2xl">
        {/* Top Academic Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                {isRecruitmentPending
                  ? 'Rekrutacja do Szkoły Średniej · Absolwent 8. klasy SP'
                  : isPrimarySchool
                    ? 'Szkoła Podstawowa im. Bolesława Chrobrego'
                    : activeProgram
                      ? `${activeProgram.trackLabel} · ${activeProgram.shortName}`
                      : 'Szkoła Średnia & Kampus — Wnętrze Szkoły'}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-amber-400" />
                  Aleja Parkowa (Wschód) · Duży Parking Szkolny
                </span>
                {!isRecruitmentPending && (
                  <span className="font-mono tabular-nums text-amber-300">
                    Klasa {save.schoolYear}/{targetDurationYears}
                  </span>
                )}
                <span className="font-mono tabular-nums text-sky-300">
                  Wiek: {age.years} lat{age.months > 0 ? `, ${age.months} mies.` : ''}
                </span>
                <span className="font-mono tabular-nums text-slate-300">
                  {formatShortDatePL(save.currentDate)} · {formatGameTime(save.currentTimeMinutes)}
                </span>
                <span className="font-mono tabular-nums text-emerald-300">
                  Średnia: {save.grades.toFixed(2)} / 6.00
                </span>
                {!isRecruitmentPending && (
                  <span className="font-mono tabular-nums text-slate-300">
                    Plan dziś: {totalProcessedToday}/{MAX_DAILY_LESSONS}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!save.inSchool && isAdult && (
              <button
                type="button"
                onClick={() => handleToggleEnrollment(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <UserCheck className="h-4 w-4" />
                Kontynuuj szkołę (18+)
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={Boolean(activeLesson)}
              className="rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-40 cursor-pointer"
              title={activeLesson ? 'Dokończ trwającą lekcję (45 min)' : 'Wyjdź ze szkoły'}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs (hidden during initial post-8th-grade recruitment) */}
        {!isRecruitmentPending && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'schedule'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Klasy & Plan lekcji (5 × 45 min)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('friends')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'friends'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Znajomi & Relacje ({SCHOOL_CLASSMATES.length + schoolSocial.peers.length})
                {activeSchoolPartner && <Heart className="h-3 w-3 text-rose-400 fill-rose-400" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('secretariat');
                  setCurrentRoomId('secretariat');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'secretariat'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                Sekretariat & Kierunek
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-400">
              <span>Energia: <strong className="text-slate-100">{save.energy}/100</strong></span>
              <span>Wiedza: <strong className="text-slate-100">{save.knowledge}/100</strong></span>
              <span>
                Pominięcia dziś:{' '}
                <strong className={remainingSkips > 0 ? 'text-amber-300' : 'text-rose-400'}>
                  {skippedCount}/{MAX_DAILY_SKIPPED_LESSONS}
                </strong>
              </span>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {feedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
                feedback.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/50 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {activeDialogue && (
            <div className="rounded-xl border border-sky-500/35 bg-sky-950/40 px-4 py-3 flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-sky-300">{activeDialogue.name}</p>
                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{activeDialogue.text}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveDialogue(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* School Time Skip & Age Sync Card */}
          {!isRecruitmentPending && save.inSchool && (() => {
            const attitudeVal = save.schoolAttitude ?? 50;
            const attMeta = getSchoolAttitudeLabel(attitudeVal);
            const skipPresets: Array<{ id: SchoolTimeSkipSelection; label: string; hint: string }> = [
              { id: 1, label: '1 mies.', hint: 'Miesiąc nauki' },
              { id: 3, label: '3 mies.', hint: 'Kwartał' },
              { id: 6, label: '6 mies.', hint: 'Pół roku' },
              { id: 12, label: '1 rok', hint: '12 miesięcy' },
              { id: 24, label: '2 lata', hint: '24 miesiące' },
              {
                id: 'until_graduation',
                label: schedState.continuingAfter18 ? 'Do końca roku' : 'Do ukończenia szkoły',
                hint: schedState.continuingAfter18 ? 'Do czerwca' : 'Pełna ścieżka',
              },
            ];
            return (
              <div className="rounded-xl border border-amber-500/35 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/25 p-4 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2">
                      <FastForward className="h-4 w-4" />
                      Pomijanie czasu szkolnego i synchronizacja z wiekiem
                    </h4>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Wybierz, o ile chcesz przesunąć czas w szkole. Kalendarz, urodziny, pełnoletność (18+), promocje do kolejnych klas oraz Twój wiek zaktualizują się automatycznie.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 shrink-0">
                    <Calendar className="h-3.5 w-3.5 text-sky-400" />
                    <span className="text-slate-400">Obecny wiek:</span>
                    <strong className="text-white">{exactAgeLabel}</strong>
                  </div>
                </div>

                {/* Duration Presets */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {skipPresets.map((preset) => {
                      const isSelected = skipSelection === preset.id;
                      return (
                        <button
                          key={String(preset.id)}
                          type="button"
                          disabled={Boolean(activeLesson)}
                          onClick={() => {
                            setSkipSelection(preset.id);
                            if (typeof preset.id === 'number') {
                              setCustomMonths(preset.id);
                            }
                          }}
                          className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer disabled:opacity-45 ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/20 text-white shadow-sm'
                              : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80'
                          }`}
                        >
                          <span className="text-xs font-bold leading-tight">{preset.label}</span>
                          <span className="text-[11px] text-slate-400 leading-tight mt-0.5">{preset.hint}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom months selector */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800/90 bg-slate-950/60 px-3 py-2">
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span>Własny zakres (miesiące):</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={1}
                        max={48}
                        step={1}
                        disabled={Boolean(activeLesson)}
                        value={typeof skipSelection === 'number' ? skipSelection : customMonths}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(60, Number(e.target.value) || 1));
                          setCustomMonths(val);
                          setSkipSelection(val);
                        }}
                        className="w-28 sm:w-40 accent-amber-400 cursor-pointer"
                      />
                      <span className="min-w-[4.5rem] text-right font-mono text-xs font-bold tabular-nums text-amber-300">
                        {typeof skipSelection === 'number' ? `${skipSelection} mies.` : `${skipPreview.monthsApprox} mies.`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live Age & School Sync Forecast + Confirm Action */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/85 p-3.5">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-slate-400">Po pominięciu ({skipPreview.daysToSkip} dni):</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-200">
                        {formatShortDatePL(save.currentDate)}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-amber-400" />
                      <span className="font-mono tabular-nums font-bold text-amber-300">
                        {formatShortDatePL(skipPreview.targetDate)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-slate-400">
                        Nowy wiek:{' '}
                        <strong className="font-mono tabular-nums text-sky-300">
                          {skipPreview.newAgeLabel}
                        </strong>
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-300">
                        {skipPreview.willGraduate ? (
                          <strong className="text-emerald-300">🎓 Ukończenie szkoły średniej i dyplom</strong>
                        ) : (
                          <span>
                            Klasa po skoku:{' '}
                            <strong className="font-mono tabular-nums text-white">
                              {skipPreview.projectedClassYear}/{skipPreview.targetDurationYears}
                            </strong>
                          </span>
                        )}
                      </span>
                      {skipPreview.crosses18 && (
                        <>
                          <span className="text-slate-600">·</span>
                          <strong className="text-emerald-400">🎂 Osiągniesz 18 lat (pełnoletność!)</strong>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(activeLesson)}
                    onClick={handleSkipSchoolTime}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 transition cursor-pointer whitespace-nowrap shadow-md shrink-0"
                  >
                    <SkipForward className="h-4 w-4" />
                    Pomiń czas szkolny
                  </button>
                </div>

                {/* Attitude Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400">Nastawienie do szkoły: </span>
                    <strong className={`px-2 py-0.5 rounded border ${attMeta.color}`}>
                      {attitudeVal}/100 — {attMeta.label}
                    </strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextAtt = Math.min(100, attitudeVal + 10);
                        onUpdateSave({ ...save, schoolAttitude: nextAtt });
                        setFeedback({ type: 'ok', text: `Zmotywowano się do nauki! Nastawienie wzrosło do ${nextAtt}/100.` });
                      }}
                      className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-slate-200 cursor-pointer"
                    >
                      Zmotywuj się (+10)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextAtt = Math.max(0, attitudeVal - 10);
                        onUpdateSave({ ...save, schoolAttitude: nextAtt });
                        setFeedback({ type: 'ok', text: `Zmniejszono zapał do nauki. Nastawienie spadło do ${nextAtt}/100.` });
                      }}
                      className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      Poluzuj (-10)
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {!isRecruitmentPending && !save.inSchool && save.graduatedHighSchool && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h4 className="font-display text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Szkoła średnia ukończona
                </h4>
                <p className="text-xs text-slate-300">
                  Twój aktualny wiek: <strong className="font-mono tabular-nums text-white">{exactAgeLabel}</strong>. Świadectwo ukończenia szkoły jest zapisane w aplikacji Dokumenty.
                </p>
              </div>
              {isAdult && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('secretariat');
                    setCurrentRoomId('secretariat');
                  }}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                >
                  Kontynuuj naukę w Sekretariacie
                </button>
              )}
            </div>
          )}

          {/* RECRUITMENT VIEW FOR 14-YEAR-OLD 8TH-GRADE GRADUATE */}
          {isRecruitmentPending && (() => {
            const q = programSearch.trim().toLowerCase();
            const trackPrograms = q
              ? SECONDARY_SCHOOL_PROGRAMS.filter(
                  (p) =>
                    p.name.toLowerCase().includes(q) ||
                    p.subtitle.toLowerCase().includes(q) ||
                    p.keySubjects.some((s) => s.toLowerCase().includes(q)) ||
                    p.trackLabel.toLowerCase().includes(q)
                )
              : getSecondaryProgramsByTrack(selectedTrack);
            const selectedProgram =
              getSecondarySchoolProgramById(selectedProgramId) ?? trackPrograms[0] ?? SECONDARY_SCHOOL_PROGRAMS[0];

            return (
              <div className="space-y-5">
                <div className="rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-950/50 via-slate-950 to-slate-950 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                      Ukończona 8. klasa Szkoły Podstawowej · Wybór dalszej edukacji
                    </p>
                    <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-white">
                      Do jakiej szkoły średniej i na jaki kierunek chcesz iść?
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-300">
                      Twój wybór określa długość nauki (3, 4 lub 5 lat), tematy codziennych lekcji, premię do wynagrodzenia na etacie oraz bonus scoringu BIK po ukończeniu szkoły.
                    </p>
                  </div>
                  <div className="shrink-0 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-2.5 text-right">
                    <p className="text-[11px] text-slate-400">Dostępnych kierunków</p>
                    <p className="font-mono text-lg font-bold text-amber-300">
                      {SECONDARY_SCHOOL_PROGRAMS.length} profili
                    </p>
                  </div>
                </div>

                {/* 3 Secondary School Track Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {SECONDARY_SCHOOL_TRACKS.map((track) => {
                    const isTrackSelected = selectedTrack === track.id && !q;
                    const count = getSecondaryProgramsByTrack(track.id).length;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          setSelectedTrack(track.id);
                          setProgramSearch('');
                          const firstInTrack = getSecondaryProgramsByTrack(track.id)[0];
                          if (firstInTrack) setSelectedProgramId(firstInTrack.id);
                        }}
                        className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                          isTrackSelected
                            ? 'border-amber-400 bg-amber-500/15 shadow-lg'
                            : 'border-slate-800 bg-slate-950/75 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-base font-bold text-white">{track.shortLabel}</span>
                          <span className="font-mono text-xs font-semibold text-amber-300">
                            {track.durationYears} lata · {count} kier.
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-emerald-300">{track.badgeText}</p>
                        <p className="mt-2 text-xs text-slate-300 leading-relaxed">{track.description}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Search & Program List */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <h4 className="font-display text-sm sm:text-base font-bold text-white">
                      {q
                        ? `Wyniki wyszukiwania (${trackPrograms.length})`
                        : `Kierunki i zawody: ${SECONDARY_SCHOOL_TRACKS.find((t) => t.id === selectedTrack)?.label}`}
                    </h4>
                    <div className="relative w-full sm:w-72">
                      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={programSearch}
                        onChange={(e) => setProgramSearch(e.target.value)}
                        placeholder="Szukaj kierunku (np. mechanik, IT, medycyna)..."
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {trackPrograms.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center text-xs text-slate-400">
                      Brak kierunków pasujących do „{programSearch}”. Wyczyść wyszukiwarkę, aby zobaczyć wszystkie kierunki.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {trackPrograms.map((prog) => {
                        const isSel = selectedProgram.id === prog.id;
                        return (
                          <button
                            key={prog.id}
                            type="button"
                            onClick={() => setSelectedProgramId(prog.id)}
                            className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                              isSel
                                ? 'border-emerald-400 bg-emerald-950/35 ring-1 ring-emerald-400/50'
                                : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-bold text-white leading-snug">{prog.name}</span>
                                <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-300">
                                  {prog.durationYears} l.
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed">{prog.subtitle}</p>
                              <p className="text-[11px] text-sky-300">
                                Przedmioty: {prog.keySubjects.join(' · ')}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[11px] font-mono tabular-nums text-slate-300">
                              <span className="text-emerald-300">+{prog.salaryBonusPct}% pensji</span>
                              <span>+{prog.knowledgeBonus} wiedzy</span>
                              <span>+{prog.bikBonus} BIK</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Sticky Enroll Confirmation Footer */}
                <div className="rounded-xl border border-emerald-500/40 bg-slate-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs text-emerald-300 font-semibold">
                      Wybrany kierunek · {selectedProgram.trackLabel}
                    </p>
                    <p className="text-sm sm:text-base font-bold text-white truncate">
                      {selectedProgram.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      Po ukończeniu: {selectedProgram.graduationTitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const res = choosePrimaryOnlyEducation(save);
                        if (res.error) {
                          setFeedback({ type: 'err', text: res.error });
                          return;
                        }
                        onUpdateSave(res.nextState);
                        setManualPickerOpen(false);
                        setFeedback({ type: 'ok', text: res.message });
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 hover:bg-slate-800 px-4 py-3 text-xs sm:text-sm font-semibold text-slate-200 transition-colors cursor-pointer"
                    >
                      Nie idę do szkoły (tylko podstawówka)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = enrollInSecondarySchool(save, selectedProgram.id);
                        if (res.error) {
                          setFeedback({ type: 'err', text: res.error });
                          return;
                        }
                        onUpdateSave(res.nextState);
                        setManualPickerOpen(false);
                        setFeedback({ type: 'ok', text: res.message });
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-lg transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Zapisz się do tej szkoły ({selectedProgram.durationYears} lata)
                    </button>
                  </div>
                </div>
                {!save.schoolEnrollmentPending && manualPickerOpen && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setManualPickerOpen(false)}
                      className="text-xs font-semibold text-slate-400 hover:text-white underline cursor-pointer"
                    >
                      Wróć do widoku szkoły
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB 1: INTERACTIVE CLASSROOMS + 5x45 MIN LESSON SCHEDULE */}
          {!isRecruitmentPending && activeTab === 'schedule' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left 7 cols: Interactive Room Floorplan & Classroom Visual */}
              <div className="lg:col-span-7 space-y-4">
                {/* Interactive School Floorplan Switcher */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Plan szkoły — kliknij salę, aby wejść
                    </p>
                    <span className="text-xs text-amber-300 font-medium">{currentRoom.floorLabel}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {SCHOOL_ROOMS.map((room) => {
                      const isCurrent = room.id === currentRoomId;
                      const slotInRoom = schedule.find((s) => s.roomId === room.id);
                      const isDone = slotInRoom && schedState.completedLessonIds.includes(slotInRoom.id);
                      const isSkipped = slotInRoom && schedState.skippedLessonIds.includes(slotInRoom.id);
                      return (
                        <button
                          key={room.id}
                          type="button"
                          disabled={Boolean(activeLesson) && activeLesson?.roomId !== room.id}
                          onClick={() => setCurrentRoomId(room.id)}
                          className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer disabled:opacity-45 ${
                            isCurrent
                              ? 'border-amber-400 bg-amber-500/15 text-white'
                              : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-bold text-amber-300">{room.code}</span>
                            {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                            {isSkipped && <SkipForward className="h-3.5 w-3.5 text-amber-400" />}
                          </div>
                          <p className="mt-0.5 text-xs font-semibold truncate">{room.subject}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Interactive Room / Classroom Scene */}
                <div className="rounded-xl border border-slate-700/80 bg-gradient-to-b from-slate-800/80 to-slate-950 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-white">
                        {activeLesson ? `${activeLesson.roomLabel} · ${activeLesson.subject}` : currentRoom.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Prowadzący: <strong className="text-slate-200">{activeLesson ? activeLesson.teacherName : currentRoom.teacherName}</strong>
                      </p>
                    </div>
                    {schedState.borrowedNotesBonus && (
                      <span className="rounded-md border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                        Notatki aktywne (+2 Wiedzy, +0.08 oceny)
                      </span>
                    )}
                  </div>

                  {/* Green School Chalkboard / Notice Board */}
                  <div className="rounded-xl border-4 border-amber-800/90 bg-[#14452f] p-4 shadow-inner space-y-2">
                    <div className="flex items-center justify-between gap-2 border-b border-emerald-200/20 pb-1.5">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-200/90">
                        {activeLesson
                          ? `LEKCJA ${activeLesson.periodNumber}/5 · ${activeLesson.startTimeLabel}–${activeLesson.endTimeLabel} (45 MIN)`
                          : currentRoom.boardTitle}
                      </span>
                      <span className="font-mono text-[11px] text-amber-200/90 tabular-nums">
                        {activeLesson ? `${lessonElapsedMin} / ${LESSON_DURATION_MINUTES} min` : save.currentDate}
                      </span>
                    </div>
                    <p className="font-display text-sm sm:text-base font-bold text-white">
                      {activeLesson
                        ? `Temat: ${activeLesson.topic}`
                        : roomLesson
                          ? `Dzisiejszy temat: ${roomLesson.topic}`
                          : currentRoom.description}
                    </p>
                    <ul className="space-y-1 text-xs font-mono text-emerald-100/90">
                      {displayedBoardLines.map((line, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-amber-300 select-none">›</span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Active 45-Minute Lesson Interactive Bar */}
                  {activeLesson ? (
                    <div className="rounded-xl border border-amber-500/45 bg-amber-950/30 p-4 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-amber-400 animate-pulse" />
                          <span className="text-sm font-bold text-amber-200">
                            Trwa lekcja: {activeLesson.subject}
                          </span>
                        </div>
                        <span className="font-mono text-sm font-bold tabular-nums text-white">
                          {lessonElapsedMin} / {LESSON_DURATION_MINUTES} min
                        </span>
                      </div>

                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-all duration-150"
                          style={{ width: `${Math.min(100, (lessonElapsedMin / LESSON_DURATION_MINUTES) * 100)}%` }}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                          Twoje zaangażowanie podczas lekcji:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {[
                            { id: 'active' as const, label: 'Zgłoś się przy tablicy', meta: '+5 Wiedzy · +0.18 oceny · -9 En.' },
                            { id: 'notes' as const, label: 'Rób dokładne notatki', meta: '+4 Wiedzy · +0.14 oceny · -7 En.' },
                            { id: 'calm' as const, label: 'Słuchaj spokojnie', meta: '+3 Wiedzy · +0.08 oceny · -5 En.' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setLessonApproach(opt.id)}
                              className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                                lessonApproach === opt.id
                                  ? 'border-amber-400 bg-amber-500/20 text-white'
                                  : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500'
                              }`}
                            >
                              <p className="text-xs font-semibold">{opt.label}</p>
                              <p className="mt-0.5 text-[11px] font-mono text-slate-400">{opt.meta}</p>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleFinishLessonNow}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                        >
                          <FastForward className="h-3.5 w-3.5" />
                          Zakończ dzwonkiem teraz (+45 min)
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Interactive Classroom Desks / Hallway Lockers Visual */
                    <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3">
                      {currentRoomId === 'hallway' ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-xs text-slate-400">
                            <span>Szafki uczniowskie i korytarz główny</span>
                            <span>Kliknij znajomego, aby zagadać</span>
                          </div>
                          <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
                            {Array.from({ length: 10 }).map((_, i) => (
                              <div
                                key={i}
                                className="h-12 rounded-md border border-blue-400/40 bg-blue-900/50 flex flex-col items-center justify-between py-1"
                              >
                                <span className="h-1 w-4 rounded-full bg-blue-300/60" />
                                <span className="font-mono text-[10px] text-blue-200">{101 + i}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : currentRoomId === 'secretariat' ? (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-white">Okienko Sekretariatu — Pani Barbara</p>
                            <p className="text-xs text-slate-400">
                              {save.inSchool
                                ? 'Twój status ucznia jest aktywny. Masz pełny dostęp do wszystkich 5 lekcji dziennie.'
                                : 'Możesz w dowolnym momencie zapisać się na kontynuację szkoły po 18-tce.'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('secretariat')}
                            className="rounded-lg bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 whitespace-nowrap cursor-pointer"
                          >
                            Otwórz sprawy 18+
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-xs text-slate-400">
                            <span>Układ ławek w sali ({currentRoom.code})</span>
                            <span>Twoje miejsce: 1. rząd przy oknie</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {['Ławka 1 · Ty + Kuba', 'Ławka 2 · Zuzia', 'Ławka 3 · Mikołaj', 'Ławka 4 · Karolina', 'Ławka 5 · Uczniowie', 'Ławka 6 · Uczniowie'].map(
                              (desk, i) => (
                                <div
                                  key={desk}
                                  className={`rounded-lg border px-2.5 py-2 text-xs ${
                                    i === 0
                                      ? 'border-amber-500/50 bg-amber-950/40 text-amber-200 font-semibold'
                                      : 'border-slate-700/80 bg-slate-800/70 text-slate-300'
                                  }`}
                                >
                                  {desk}
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      {/* Quick interact with classmates in corridor/classroom */}
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800">
                        <span className="text-[11px] text-slate-400">Znajomi na przerwie:</span>
                        {SCHOOL_CLASSMATES.map((mate) => (
                          <button
                            key={mate.id}
                            type="button"
                            onClick={() => handleFriendAction(mate.id, 'chat')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: mate.shirtHex }}
                            />
                            {mate.name.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right 5 cols: Harmonogram Zajęć (up to 5 lessons x 45 min, max 1 skip) */}
              <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Harmonogram zajęć (do {MAX_DAILY_LESSONS} lekcji)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Każda lekcja trwa <strong className="text-slate-200">45 minut</strong>. Możesz pominąć maks.{' '}
                      <strong className="text-amber-300">1 lekcję</strong> dziennie.
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-emerald-300 shrink-0">
                    {completedCount}/{MAX_DAILY_LESSONS} zal.
                  </span>
                </div>

                {!save.inSchool && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-950/40 p-3 space-y-2">
                    <p className="text-xs text-amber-200">
                      Ukończyłeś 18 lat i nie jesteś obecnie zapisany na zajęcia. Chcesz kontynuować szkołę?
                    </p>
                    <button
                      type="button"
                      onClick={() => handleToggleEnrollment(true)}
                      className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 cursor-pointer"
                    >
                      Zapisz się na kontynuację szkoły (18+)
                    </button>
                  </div>
                )}

                <div className="space-y-2.5">
                  {schedule.map((slot) => {
                    const isCompleted = schedState.completedLessonIds.includes(slot.id);
                    const isSkipped = schedState.skippedLessonIds.includes(slot.id);
                    const isRunning = activeLesson?.id === slot.id;
                    const isPending = !isCompleted && !isSkipped;

                    return (
                      <div
                        key={slot.id}
                        className={`rounded-xl border p-3 space-y-2 transition-colors ${
                          isRunning
                            ? 'border-amber-400 bg-amber-950/35'
                            : isCompleted
                              ? 'border-emerald-800/60 bg-emerald-950/20'
                              : isSkipped
                                ? 'border-slate-800 bg-slate-900/50 opacity-75'
                                : 'border-slate-800 bg-slate-900/90 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-400">
                              <span className="font-bold text-amber-300">Lekcja {slot.periodNumber}</span>
                              <span>{slot.startTimeLabel}–{slot.endTimeLabel}</span>
                              <span>· 45 min</span>
                              <span>· {slot.roomLabel}</span>
                            </div>
                            <p className="mt-0.5 text-sm font-semibold text-white truncate">{slot.subject}</p>
                            <p className="text-xs text-slate-400 truncate">{slot.topic}</p>
                          </div>

                          <span
                            className={`shrink-0 text-[11px] font-semibold ${
                              isRunning
                                ? 'text-amber-300'
                                : isCompleted
                                  ? 'text-emerald-400'
                                  : isSkipped
                                    ? 'text-slate-400'
                                    : 'text-sky-300'
                            }`}
                          >
                            {isRunning
                              ? 'W trakcie'
                              : isCompleted
                                ? 'Ukończona'
                                : isSkipped
                                  ? 'Pominięta'
                                  : 'Oczekuje'}
                          </span>
                        </div>

                        {isPending && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={Boolean(activeLesson) || !save.inSchool}
                              onClick={() => handleStartLesson(slot)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Rozpocznij (45 min)
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(activeLesson) || !save.inSchool || remainingSkips <= 0}
                              onClick={() => handleSkipLesson(slot)}
                              title={
                                remainingSkips > 0
                                  ? 'Pomiń tę lekcję (maks. 1 dziennie)'
                                  : 'Wykorzystałeś już dzisiejsze pominięcie (1/1)'
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-35 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <SkipForward className="h-3.5 w-3.5 text-amber-400" />
                              Pomiń ({remainingSkips}/1)
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SCHOOL CLASSMATES, NEW FRIENDS & DATING */}
          {!isRecruitmentPending && activeTab === 'friends' && (
            <div className="space-y-5">
              {/* Meet New School Peers & Active Relationship */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                      <UserPlus className="h-4 w-4 text-sky-400" />
                      Poznawanie nowych znajomości w szkole
                    </h3>
                    <p className="text-xs text-slate-400">
                      Poznawaj nowe koleżanki i kolegów z równoległych klas, buduj przyjaźń albo sympatię — gdy zdobędziesz zaufanie, możesz zaproponować wspólne chodzenie (dziewczyna / chłopak).
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleMeetNewPeer()}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Poznaj kogoś losowo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMeetNewPeer('female')}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      👧 Poznaj koleżankę
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMeetNewPeer('male')}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      🧑 Poznaj kolegę
                    </button>
                  </div>
                </div>

                {activeSchoolPartner && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                        <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
                        Związek ze szkoły · Twoja {activeSchoolPartner.gender === 'female' ? 'dziewczyna' : 'chłopak'}:{' '}
                        <span className="text-white">{activeSchoolPartner.name}</span>
                      </p>
                      <p className="text-[11px] text-slate-300 font-mono tabular-nums">
                        {activeSchoolPartner.classLabel} · {activeSchoolPartner.age} l. · Bliskość {activeSchoolPartner.closeness}% · Sympatia {activeSchoolPartner.romance}% · Spotkań: {activeSchoolPartner.datesCount}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handlePeerAction(activeSchoolPartner.id, 'date_school')}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Heart className="h-3.5 w-3.5" />
                        Spotkanie po szkole
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePeerAction(activeSchoolPartner.id, 'breakup')}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 cursor-pointer"
                      >
                        Zerwij
                      </button>
                    </div>
                  </div>
                )}

                {schoolSocial.peers.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
                    Nie poznałeś jeszcze nikogo nowego z innych klas. Kliknij przycisk powyżej, aby zaczepić kogoś na szkolnym korytarzu!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {schoolSocial.peers.map((peer) => {
                      const isDating = peer.relation === 'dating';
                      const relLabel =
                        peer.relation === 'dating'
                          ? peer.gender === 'female'
                            ? '💕 Dziewczyna'
                            : '💕 Chłopak'
                          : peer.relation === 'close_friend'
                            ? 'Bliska przyjaźń'
                            : peer.relation === 'friend'
                              ? peer.gender === 'female'
                                ? 'Koleżanka'
                                : 'Kolega'
                              : peer.relation === 'ex'
                                ? 'Była relacja'
                                : 'Nowa znajomość';
                      return (
                        <div
                          key={peer.id}
                          className={`rounded-xl border p-4 space-y-3 ${
                            isDating
                              ? 'border-rose-500/60 bg-rose-950/20'
                              : 'border-slate-800 bg-slate-900/80'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-3 min-w-0">
                              <div
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                                style={{ backgroundColor: peer.shirtColorHex }}
                              >
                                {peer.name
                                  .split(' ')
                                  .map((p) => p[0])
                                  .join('')
                                  .slice(0, 2)}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-semibold text-sm text-white truncate">
                                  {peer.name}
                                </h4>
                                <p className="text-[11px] text-slate-400">
                                  {peer.classLabel} · {peer.age} lat · Hobby: {peer.hobby}
                                </p>
                                <p className="text-[11px] text-slate-300 mt-0.5">{peer.personality}</p>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                isDating
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}
                            >
                              {relLabel}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                            <div>
                              <div className="flex justify-between text-slate-400 mb-1">
                                <span>Bliskość</span>
                                <span className="text-sky-300">{peer.closeness}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div className="h-full bg-sky-500" style={{ width: `${peer.closeness}%` }} />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-slate-400 mb-1">
                                <span>Sympatia</span>
                                <span className="text-rose-300">{peer.romance}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div className="h-full bg-rose-500" style={{ width: `${peer.romance}%` }} />
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => handlePeerAction(peer.id, 'chat')}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-100 cursor-pointer"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-sky-400" />
                              Pogadaj
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePeerAction(peer.id, 'hangout')}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-100 cursor-pointer"
                            >
                              Spędź przerwę
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePeerAction(peer.id, 'notes')}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-100 cursor-pointer"
                            >
                              <NotebookPen className="h-3.5 w-3.5 text-emerald-400" />
                              Notatki
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePeerAction(peer.id, 'flirt')}
                              className="inline-flex items-center gap-1 rounded-lg bg-pink-950/60 hover:bg-pink-900/70 border border-pink-700/60 px-2.5 py-1.5 text-xs font-medium text-pink-200 cursor-pointer"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-pink-400" />
                              Okaż sympatię
                            </button>
                            {isDating ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handlePeerAction(peer.id, 'date_school')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                                >
                                  <Heart className="h-3.5 w-3.5" />
                                  Spacer po szkole
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePeerAction(peer.id, 'breakup')}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 cursor-pointer"
                                >
                                  Zerwij
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handlePeerAction(peer.id, 'ask_relationship')}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-600/85 hover:bg-rose-500 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                              >
                                <Heart className="h-3.5 w-3.5" />
                                Zaproponuj związek
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-white">Znajomi z klasy (Stała ekipa)</h3>
                  <p className="text-xs text-slate-400">
                    Twoje relacje ze znajomymi: <strong className="text-amber-300">{friendsRelOpt.label}</strong>. Możesz pogadać na przerwie, pożyczyć notatki przed lekcją albo pokazać auto na szkolnym parkingu.
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-300">
                  {topCar ? `Na parkingu: ${topCar.config.brand} ${topCar.config.modelName} (${topCar.config.hp} KM)` : 'Brak własnego auta na parkingu'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SCHOOL_CLASSMATES.map((mate) => {
                  const mateRoom = SCHOOL_ROOMS.find((r) => r.id === mate.roomId);
                  const greeting = getClassmateDialogue(
                    mate,
                    save.startPreferences?.friendsRelation,
                    'greeting',
                    topCar ? `${topCar.config.brand} ${topCar.config.modelName}` : null,
                    topCar?.config?.hp
                  );
                  return (
                    <div
                      key={mate.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-inner"
                          style={{ backgroundColor: mate.shirtHex }}
                        >
                          {mate.name
                            .split(' ')
                            .map((p) => p[0])
                            .join('')}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-sm text-white">
                            {mate.name} <span className="text-amber-300">„{mate.nickname}”</span>
                          </h4>
                          <p className="text-xs text-slate-400">
                            {mate.role} · Lokalizacja: {mateRoom?.code || 'HOL'}
                          </p>
                          <p className="mt-1 text-xs text-slate-300 italic">{greeting}</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">{mate.bio}</p>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleFriendAction(mate.id, 'chat')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-100 cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-sky-400" />
                          Pogadaj na przerwie
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFriendAction(mate.id, 'notes')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-100 cursor-pointer"
                        >
                          <NotebookPen className="h-3.5 w-3.5 text-emerald-400" />
                          Pożycz notatki
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFriendAction(mate.id, 'car_flex')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-100 cursor-pointer"
                        >
                          <Car className="h-3.5 w-3.5 text-amber-400" />
                          Pokaż auto na parkingu
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: SECRETARIAT & POST-18 SCHOOL CONTINUATION */}
          {!isRecruitmentPending && activeTab === 'secretariat' && (
            <div className="max-w-3xl mx-auto rounded-xl border border-slate-800 bg-slate-950/75 p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                    Sekretariat Kampusu · Pani Barbara
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">
                    {isPrimarySchool
                      ? `Szkoła Podstawowa · Klasa ${save.schoolYear}/8`
                      : activeProgram
                        ? `${activeProgram.trackLabel} · ${activeProgram.name}`
                        : 'Kontynuacja szkoły i dane ucznia'}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {isPrimarySchool
                      ? 'Uczęszczasz do obowiązkowej 8-letniej Szkoły Podstawowej. Po ukończeniu 8. klasy otworzy się rekrutacja do Liceum, Technikum i Zawodówki.'
                      : activeProgram
                        ? `${activeProgram.subtitle} Dyplom po ukończeniu: ${activeProgram.graduationTitle}.`
                        : 'Jeśli masz już 18 lat (lub więcej) i chcesz nadal chodzić na lekcje, rozwijać wiedzę, utrzymywać średnią ocen i spotykać znajomych ze szkoły — możesz w dowolnej chwili zapisać się na kontynuację nauki.'}
                  </p>
                </div>
                <GraduationCap className="h-8 w-8 shrink-0 text-amber-400" />
              </div>

              {save.parentCarPromise?.offered && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-950/35 p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-300">
                      Motywacja od {save.parentCarPromise.speaker === 'Mama' ? 'Mamy' : 'Taty'}: auto za ukończenie szkoły!
                    </span>
                    <span className="font-mono text-[11px] uppercase text-slate-200">
                      {save.parentCarPromise.status === 'fulfilled'
                        ? 'Spełniona'
                        : save.parentCarPromise.status === 'missed'
                          ? 'Niespełniona'
                          : 'W trakcie'}
                    </span>
                  </div>
                  <p className="text-slate-300">
                    Cel: {save.parentCarPromise.promisedTierLabel} · Wymagana średnia ≥{' '}
                    <strong className="text-white">{save.parentCarPromise.requiredGrades.toFixed(2)}</strong> (teraz{' '}
                    {save.grades.toFixed(2)}) oraz wiedza ≥{' '}
                    <strong className="text-white">{save.parentCarPromise.requiredKnowledge}/100</strong> (teraz{' '}
                    {save.knowledge}/100).
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3.5">
                  <p className="text-xs text-slate-400">Status ucznia</p>
                  <p className={`mt-1 text-sm font-bold ${save.inSchool ? 'text-emerald-400' : 'text-slate-300'}`}>
                    {save.inSchool
                      ? isAdult && schedState.continuingAfter18
                        ? `Aktywny (${save.schoolYear}/${targetDurationYears} kl. · 18+)`
                        : `Uczeń · ${save.schoolYear}/${targetDurationYears} klasa`
                      : save.graduatedHighSchool
                        ? 'Absolwent szkoły średniej'
                        : 'Poza szkołą'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3.5">
                  <p className="text-xs text-slate-400">Ukończone lekcje (łącznie)</p>
                  <p className="mt-1 font-mono text-base font-bold tabular-nums text-white">
                    {schedState.totalLessonsCompleted}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3.5">
                  <p className="text-xs text-slate-400">Średnia ocen / Wiedza</p>
                  <p className="mt-1 font-mono text-base font-bold tabular-nums text-white">
                    {save.grades.toFixed(2)} · {save.knowledge}/100
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="text-xs text-slate-400">
                  {isPrimarySchool
                    ? 'Obowiązek szkolny: uczęszczaj na lekcje lub użyj Pominięcia czasu, aby przejść do kolejnych klas i ukończyć 8. klasę.'
                    : save.inSchool
                      ? isAdult
                        ? 'Jako osoba pełnoletnia (18+) sam decydujesz, czy kontynuujesz zajęcia w szkole.'
                        : 'Możesz zmienić wybraną szkołę / kierunek albo zakończyć edukację na szkole podstawowej.'
                      : save.graduatedHighSchool
                        ? 'Ukończyłeś szkołę średnią. Możesz ponownie wybrać kierunek lub kontynuować naukę.'
                        : 'Aktualnie nie chodzisz do szkoły (wykształcenie podstawowe). Możesz wybrać szkołę w dowolnym momencie.'}
                </div>

                <div className="flex flex-wrap gap-2">
                  {!isPrimarySchool && (
                    <>
                      <button
                        type="button"
                        onClick={() => setManualPickerOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 px-3.5 py-2.5 text-xs font-bold text-amber-200 cursor-pointer"
                      >
                        <GraduationCap className="h-4 w-4" />
                        {save.inSchool ? 'Zmień szkołę / kierunek' : 'Wybierz szkołę i kierunek'}
                      </button>

                      {save.inSchool && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = choosePrimaryOnlyEducation(save);
                            if (res.error) {
                              setFeedback({ type: 'err', text: res.error });
                              return;
                            }
                            onUpdateSave(res.nextState);
                            setFeedback({ type: 'ok', text: res.message });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/50 hover:bg-rose-900/60 px-3.5 py-2.5 text-xs font-semibold text-rose-200 cursor-pointer"
                        >
                          Nie chodzę do szkoły (tylko podstawówka)
                        </button>
                      )}
                    </>
                  )}

                  {isAdult && (
                    !save.inSchool ? (
                      <button
                        type="button"
                        onClick={() => handleToggleEnrollment(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <UserCheck className="h-4 w-4" />
                        Zapisz się i kontynuuj szkołę (18+)
                      </button>
                    ) : !schedState.continuingAfter18 ? (
                      <button
                        type="button"
                        onClick={() => handleToggleEnrollment(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <UserCheck className="h-4 w-4" />
                        Potwierdź kontynuację po 18-tce
                      </button>
                    ) : null
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
