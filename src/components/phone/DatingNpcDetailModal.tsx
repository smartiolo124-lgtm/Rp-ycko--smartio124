import React, { useState } from 'react';
import {
  CalendarHeart,
  Car,
  Coffee,
  Eye,
  Heart,
  Home,
  Lock,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import {
  canInviteHome,
  DATING_DATE_SPECS,
  DATING_PLAYER_FEELINGS,
  getGoalLabel,
  getIntentionLabel,
  getNpcCurrentScheduleSlot,
  getRelationshipStageLabel,
  getTraitLabel,
  goOnDatingDate,
  likeDatingProfile,
  passDatingProfile,
  proposeRelationshipStage,
  startHomeVisit,
  updatePlayerPerspectiveOnNpc,
  type DatingDateTypeId,
  type DatingMatchRecord,
  type DatingPlayerFeelingId,
  type DatingProfile,
} from '../../game/datingPortal';
import type { SaveGame } from '../../game/types';
import { DatingNpcGalleryCarousel } from './DatingAvatar';

interface DatingNpcDetailModalProps {
  save: SaveGame;
  profile: DatingProfile;
  match?: DatingMatchRecord;
  onUpdateSave: (next: SaveGame) => void;
  onOpenChat: (profileId: string) => void;
  onOpenHomeVisit: () => void;
  onClose: () => void;
}

function StatBar({ label, value, colorClass = 'bg-rose-500' }: { label: string; value: number; colorClass?: string }) {
  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-slate-600 dark:text-slate-300 font-medium">{label}</span>
        <span className="font-mono tabular-nums font-bold">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${colorClass}`} style={{ width: `${Math.max(2, value)}%` }} />
      </div>
    </div>
  );
}

export const DatingNpcDetailModal: React.FC<DatingNpcDetailModalProps> = ({
  save,
  profile,
  match,
  onUpdateSave,
  onOpenChat,
  onOpenHomeVisit,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const dp = save.datingPortal;
  const isLiked = dp?.likedIds.includes(profile.id);
  const isRealMatch = Boolean(match && match.stage !== 'none');
  const scheduleSlot = getNpcCurrentScheduleSlot(profile, save.currentTimeMinutes);
  const perspective = match?.playerPerspective ?? {
    feeling: 'interesting' as DatingPlayerFeelingId,
    playerAttraction: 58,
    playerSympathy: 54,
    playerInfatuation: 24,
    characterMatch: 52,
  };
  const stats = match?.stats;
  const discoveredLevel = match?.discoveredIntentLevel ?? 0;
  const ownedCars = (save.ownedCars || []).filter((c) => !c.confiscatedByPolice);
  const [selectedCarId, setSelectedCarId] = useState<string>(ownedCars[0]?.id || '');
  const homeEligibility = canInviteHome(save);

  const npcFeelsText = !match
    ? 'Nieznana — porozmawiajcie, aby poznać nastawienie'
    : match.npcFeelsTowardPlayer === 'in_love'
      ? 'Mocno zaangażowana/y i zakochana/y'
      : match.npcFeelsTowardPlayer === 'interested'
        ? 'Wyraźnie zainteresowana/y i otwarta/y'
        : match.npcFeelsTowardPlayer === 'curious'
          ? 'Zaciekawiona/y, ale ostrożna/y'
          : match.npcFeelsTowardPlayer === 'guarded'
            ? 'Zdystansowana/y — bada Twoje intencje'
            : match.npcFeelsTowardPlayer === 'annoyed'
              ? 'Zirytowana/y (kłótnia lub chłód)'
              : 'Brak zainteresowania po jej/jego stronie';

  const handleTriggerDate = (dateId: DatingDateTypeId) => {
    const res = goOnDatingDate(save, profile.id, dateId, selectedCarId || undefined);
    setFeedback({ ok: res.success, text: res.summaryText });
    if (res.success) {
      onUpdateSave(res.nextState);
      setShowDatePicker(false);
    } else if (res.nextState !== save) {
      onUpdateSave(res.nextState);
    }
  };

  const handleInviteHome = () => {
    const res = startHomeVisit(save, profile.id);
    if (res.started) {
      onUpdateSave(res.nextState);
      onOpenHomeVisit();
    } else {
      setFeedback({ ok: false, text: res.feedback });
    }
  };

  const handleStage = (target: 'relationship' | 'engaged' | 'cohabiting' | 'breakup') => {
    const res = proposeRelationshipStage(save, profile.id, target);
    setFeedback({ ok: res.accepted, text: res.feedback });
    onUpdateSave(res.nextState);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2.5">
      <div className="w-full max-w-md max-h-[90vh] rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Compact Header */}
        <div className="px-3.5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-bold truncate">
              {profile.name}, {profile.age} · {profile.city}
            </h3>
            <p className="text-[11px] text-slate-500 truncate">
              {profile.job} · {scheduleSlot.activity}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
          {/* Swipeable Gallery */}
          <DatingNpcGalleryCarousel
            photos={profile.photos}
            palette={profile.avatarPalette}
            isMale={profile.gender === 'man'}
            name={profile.name}
            heightClass="h-60"
          />

          {feedback && (
            <div
              className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
                feedback.ok
                  ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                  : 'border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Bio & Details */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Profil i wymagania
              </span>
              <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                Cel: {getGoalLabel(profile.goal)}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">{profile.bio}</p>
            <div className="pt-1 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
              <p><strong>Sytuacja życiowa:</strong> {profile.lifeSituation}</p>
              <p><strong>Charakter:</strong> {profile.personality}</p>
              <p><strong>Wymagania:</strong> {profile.partnerRequirements}</p>
              <p><strong>Styl życia:</strong> {profile.addictionLabel} · {profile.wealthLabel}</p>
              <p className="text-slate-500">
                {profile.traits.map((t) => getTraitLabel(t)).join(' · ')}
              </p>
            </div>
          </div>

          {/* SECTION A: PLAYER SUBJECTIVE PERSPECTIVE */}
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                <Heart className="w-3.5 h-3.5" /> Moja perspektywa wobec tej osoby
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <label className="space-y-1">
                <span className="text-[10px] text-slate-500">Moje odczucie (wybierz lub zmieniaj wraz z poznaniem):</span>
                <select
                  value={perspective.feeling}
                  onChange={(e) =>
                    onUpdateSave(
                      updatePlayerPerspectiveOnNpc(save, profile.id, {
                        feeling: e.target.value as DatingPlayerFeelingId,
                      })
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs font-semibold"
                >
                  {DATING_PLAYER_FEELINGS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} — {f.description}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-1">
              <StatBar label="Atrakcyjność dla mnie" value={perspective.playerAttraction} colorClass="bg-rose-500" />
              <StatBar label="Moja sympatia" value={perspective.playerSympathy} colorClass="bg-amber-500" />
              <StatBar label="Zauroczenie" value={perspective.playerInfatuation} colorClass="bg-pink-500" />
              <StatBar label="Dopasowanie charakterów" value={perspective.characterMatch} colorClass="bg-emerald-500" />
            </div>
          </div>

          {/* SECTION B: NPC INTENTIONS & ATTITUDE TOWARD PLAYER (PROGRESSIVE REVEAL) */}
          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/50 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                <Eye className="w-3.5 h-3.5" /> Intencje i nastawienie wobec mnie
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                Odkryto {discoveredLevel}/3
              </span>
            </div>

            <p className="text-[11px] text-slate-700 dark:text-slate-200">
              <strong>Nastawienie:</strong> {npcFeelsText}
            </p>

            {discoveredLevel === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-2.5 flex items-center gap-2 text-[11px] text-slate-500">
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  Prawdziwe intencje są jeszcze ukryte. Rozmawiaj na czacie, zadawaj pytania o oczekiwania lub umawiaj się na spotkania, aby odkryć, czego naprawdę chce {profile.name}.
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                {match?.discoveredIntentClues.map((clue, idx) => (
                  <p
                    key={idx}
                    className="rounded-lg bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/70 dark:border-indigo-900/50 px-2.5 py-1.5 text-[11px] text-indigo-950 dark:text-indigo-200"
                  >
                    • {clue}
                  </p>
                ))}
                {discoveredLevel >= 3 && (
                  <div className="pt-1">
                    <p className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 mb-1">
                      Rozpoznane intencje:
                    </p>
                    <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                      {profile.trueIntentions.map((id) => getIntentionLabel(id)).join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SECTION C: 7 RELATIONSHIP STATS & PROGRESSION (WHEN MATCHED) */}
          {isRealMatch && stats && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Relacja: {getRelationshipStageLabel(match!.stage)}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  Randki: {match!.datesCompleted}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                <StatBar label="Sympatia" value={stats.sympathy} colorClass="bg-emerald-500" />
                <StatBar label="Zaufanie" value={stats.trust} colorClass="bg-sky-500" />
                <StatBar label="Atrakcyjność" value={stats.attraction} colorClass="bg-rose-500" />
                <StatBar label="Zainteresowanie" value={stats.interest} colorClass="bg-amber-500" />
                <StatBar label="Zaangażowanie" value={stats.commitment} colorClass="bg-indigo-500" />
                <StatBar label="Przywiązanie" value={stats.attachment} colorClass="bg-purple-500" />
                <StatBar label="Zazdrość" value={stats.jealousy} colorClass="bg-orange-500" />
              </div>

              {/* Date Picker */}
              {showDatePicker ? (
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold">Wybierz formę spotkania</span>
                    <button
                      type="button"
                      onClick={() => setShowDatePicker(false)}
                      className="text-[10px] text-slate-500 underline cursor-pointer"
                    >
                      Zamknij
                    </button>
                  </div>
                  {ownedCars.length > 0 && (
                    <select
                      value={selectedCarId}
                      onChange={(e) => setSelectedCarId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-[11px]"
                    >
                      {ownedCars.map((c) => (
                        <option key={c.id} value={c.id}>
                          Auto: {c.config.brand} {c.config.modelName} ({c.config.hp} KM)
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="space-y-1.5">
                    {DATING_DATE_SPECS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        disabled={Boolean(d.requiresCar && ownedCars.length === 0)}
                        onClick={() => handleTriggerDate(d.id)}
                        className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-rose-400 px-2.5 py-2 disabled:opacity-45 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                          <span className="inline-flex items-center gap-1">
                            {d.id === 'car_ride' ? <Car className="w-3.5 h-3.5" /> : <Coffee className="w-3.5 h-3.5" />}
                            {d.label}
                          </span>
                          <span className="font-mono text-rose-600 dark:text-rose-400">
                            {d.costPln === 0 ? 'Darmowe' : formatPLN(d.costPln)}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">{d.description}</p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowDatePicker(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 py-2.5 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <CalendarHeart className="w-3.5 h-3.5" /> Zaproś na randkę
                  </button>
                  <button
                    type="button"
                    onClick={handleInviteHome}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[11px] font-bold cursor-pointer ${
                      homeEligibility.allowed
                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                    title={homeEligibility.reason}
                  >
                    <Home className="w-3.5 h-3.5" /> Zaproś do domu
                  </button>
                </div>
              )}

              {/* Relationship Milestone Proposals */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {match!.stage !== 'relationship' && match!.stage !== 'engaged' && match!.stage !== 'cohabiting' && (
                  <button
                    type="button"
                    onClick={() => handleStage('relationship')}
                    className="rounded-lg border border-rose-300 dark:border-rose-800 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
                  >
                    Zaproponuj związek ❤️
                  </button>
                )}
                {(match!.stage === 'relationship' || match!.stage === 'cohabiting') && (
                  <button
                    type="button"
                    onClick={() => handleStage('engaged')}
                    className="rounded-lg border border-amber-300 dark:border-amber-700 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 cursor-pointer"
                  >
                    Oświadcz się 💍
                  </button>
                )}
                {(match!.stage === 'relationship' || match!.stage === 'engaged') && (
                  <button
                    type="button"
                    onClick={() => handleStage('cohabiting')}
                    className="rounded-lg border border-emerald-300 dark:border-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                  >
                    Zamieszkajcie razem 🏠
                  </button>
                )}
                {match!.stage !== 'broken_up' && (
                  <button
                    type="button"
                    onClick={() => handleStage('breakup')}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-500 cursor-pointer"
                  >
                    Zakończ relację
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="px-3.5 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
          {isRealMatch ? (
            <button
              type="button"
              onClick={() => {
                onOpenChat(profile.id);
                onClose();
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-2.5 text-xs font-bold cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" /> Otwórz wiadomości
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  onUpdateSave(passDatingProfile(save, profile.id));
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" /> Pomiń
              </button>
              <button
                type="button"
                disabled={isLiked}
                onClick={() => {
                  const res = likeDatingProfile(save, profile.id);
                  onUpdateSave(res.nextState);
                  if (res.matched) {
                    setFeedback({ ok: true, text: `Dopasowanie! ${res.profileName} również Cię polubił/a!` });
                  } else {
                    setFeedback({ ok: true, text: `Wysłano polubienie do ${res.profileName}.` });
                  }
                }}
                className="flex-[1.5] inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                {isLiked ? <UserCheck className="w-4 h-4" /> : <Heart className="w-4 h-4" />}
                {isLiked ? 'Polubiono' : 'Polub profil'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
