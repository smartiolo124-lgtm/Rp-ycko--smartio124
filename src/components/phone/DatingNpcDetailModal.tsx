import React, { useState } from 'react';
import {
  Baby,
  CalendarHeart,
  Camera,
  Car,
  CheckCircle2,
  Coffee,
  Eye,
  Heart,
  Home,
  Lock,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import {
  askPartnerForAssetSaleConsent,
  canInviteHome,
  DATING_DATE_SPECS,
  DATING_PLAYER_FEELINGS,
  DATING_ROMANTIC_ACTION_SPECS,
  DATING_WEDDING_SPECS,
  dismissDatingCompanion,
  getCustomNpcPhotos,
  getEffectiveNpcPhotos,
  getGoalLabel,
  getIntentionLabel,
  getNpcCurrentScheduleSlot,
  getPartnerAssetsSpec,
  getPartnerRoleLabel,
  getRelationshipStageLabel,
  getTraitLabel,
  goOnDatingDate,
  likeDatingProfile,
  passDatingProfile,
  performRomanticAction,
  proposeMarriageWedding,
  proposeRelationshipStage,
  startHomeVisit,
  summonDatingCompanion,
  tryForBaby,
  updatePlayerPerspectiveOnNpc,
  type DatingDateTypeId,
  type DatingMatchRecord,
  type DatingPlayerFeelingId,
  type DatingProfile,
  type DatingRomanticActionId,
  type DatingWeddingTypeId,
} from '../../game/datingPortal';
import type { SaveGame } from '../../game/types';
import { DatingNpcGalleryCarousel } from './DatingAvatar';
import { DatingFamilyPanel } from './DatingFamilyPanel';
import { DatingNpcPhotoManagerModal } from './DatingNpcPhotoManagerModal';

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
  const [showPhotoManager, setShowPhotoManager] = useState(false);
  const [showWeddingPicker, setShowWeddingPicker] = useState(false);
  const [showFamilyPanel, setShowFamilyPanel] = useState(false);

  const dp = save.datingPortal;
  const partnerAssets = getPartnerAssetsSpec(profile);
  const partnerCarOwned = (save.ownedCars || []).find(
    (c) => c.sharedPartnerProfileId === profile.id
  );
  const partnerPropMeta = partnerAssets.housing
    ? save.realEstate?.partnerOwnedProperties?.[partnerAssets.housing.propertyId]
    : undefined;
  const effectivePhotos = getEffectiveNpcPhotos(dp, profile);
  const customPhotoCount = getCustomNpcPhotos(dp, profile.id).length;
  const isActiveCompanion = Boolean(
    dp?.activeCompanion?.active && dp.activeCompanion.profileId === profile.id
  );
  const partnerRole = getPartnerRoleLabel(profile, match?.stage);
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

  const handleSummonCompanion = () => {
    if (isActiveCompanion) {
      onUpdateSave(dismissDatingCompanion(save));
      setFeedback(null);
      return;
    }
    const res = summonDatingCompanion(save, profile.id, 'walking');
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.started, text: res.feedback });
  };

  const handleRomanticAction = (actionId: DatingRomanticActionId) => {
    const res = performRomanticAction(save, profile.id, actionId);
    onUpdateSave(res.nextState);
    if (actionId === 'end_meetup') {
      setFeedback(null);
    } else {
      setFeedback({ ok: res.accepted, text: res.reactionText });
    }
  };

  const handleWedding = (weddingType: DatingWeddingTypeId) => {
    const res = proposeMarriageWedding(save, profile, weddingType);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.accepted, text: res.feedback });
    if (res.accepted) setShowWeddingPicker(false);
  };

  const handleTryForBaby = () => {
    const res = tryForBaby(save, profile);
    onUpdateSave(res.nextState);
    setFeedback({ ok: res.started, text: res.feedback });
    if (res.started) setShowFamilyPanel(true);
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
          <div className="space-y-2">
            <DatingNpcGalleryCarousel
              photos={effectivePhotos}
              palette={profile.avatarPalette}
              isMale={profile.gender === 'man'}
              name={profile.name}
              heightClass="h-60"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPhotoManager(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100/70 dark:hover:bg-rose-900/40 py-2 text-[11px] font-bold text-rose-700 dark:text-rose-200 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {customPhotoCount > 0
                  ? `Prywatne zdjęcia (${customPhotoCount})`
                  : 'Wybierz prywatne zdjęcia'}
              </button>
              <button
                type="button"
                onClick={handleSummonCompanion}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-bold cursor-pointer ${
                  isActiveCompanion
                    ? 'border border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-200'
                    : 'bg-rose-600 hover:bg-rose-500 text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                {isActiveCompanion
                  ? `${partnerRole} obok ✓`
                  : `Zawołaj: ${partnerRole}`}
              </button>
            </div>
          </div>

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
            {(partnerAssets.housing || partnerAssets.car) && (
              <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  Majątek tej osoby (wspólny po zamieszkaniu lub ślubie)
                </p>
                {partnerAssets.housing && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 min-w-0 truncate">
                      <Home className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="truncate">
                        {partnerAssets.housing.ownershipType === 'owned' ? 'Własne: ' : 'Wynajem: '}
                        {partnerAssets.housing.label}
                      </span>
                    </span>
                    {partnerPropMeta ? (
                      partnerPropMeta.saleApproved ? (
                        <span className="text-[10px] font-bold text-emerald-600 inline-flex items-center gap-0.5 shrink-0">
                          <CheckCircle2 className="w-3 h-3" /> Zgoda ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const res = askPartnerForAssetSaleConsent(
                              save,
                              profile.id,
                              'property',
                              partnerAssets.housing!.propertyId
                            );
                            onUpdateSave(res.nextState);
                            setFeedback({ ok: res.approved, text: res.feedback });
                          }}
                          className="rounded-md bg-amber-600 hover:bg-amber-500 px-2 py-0.5 text-[9px] font-bold text-white shrink-0 cursor-pointer"
                        >
                          Poproś o zgodę
                        </button>
                      )
                    ) : (
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                    )}
                  </div>
                )}
                {partnerAssets.car && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 min-w-0 truncate">
                      <Car className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      <span className="truncate">
                        {partnerAssets.car.brand} {partnerAssets.car.modelName} ({partnerAssets.car.year})
                      </span>
                    </span>
                    {partnerCarOwned ? (
                      partnerCarOwned.partnerSaleApproved ? (
                        <span className="text-[10px] font-bold text-emerald-600 inline-flex items-center gap-0.5 shrink-0">
                          <CheckCircle2 className="w-3 h-3" /> Zgoda ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const res = askPartnerForAssetSaleConsent(
                              save,
                              profile.id,
                              'car',
                              partnerCarOwned.id
                            );
                            onUpdateSave(res.nextState);
                            setFeedback({ ok: res.approved, text: res.feedback });
                          }}
                          className="rounded-md bg-amber-600 hover:bg-amber-500 px-2 py-0.5 text-[9px] font-bold text-white shrink-0 cursor-pointer"
                        >
                          Poproś o zgodę
                        </button>
                      )
                    ) : (
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                    )}
                  </div>
                )}
              </div>
            )}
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

              {/* Quick Romantic Gestures */}
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/35 dark:bg-rose-950/20 p-2.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    Bliskość i gesty ({partnerRole})
                  </span>
                  {isActiveCompanion && dp?.activeCompanion?.mode === 'holding_hands' && (
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Trzymacie się za rękę 🤝
                    </span>
                  )}
                </div>

                {/* Highlighted Intense Arousal Action */}
                {DATING_ROMANTIC_ACTION_SPECS.filter((a) => a.category === 'intense').map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => handleRomanticAction(act.id)}
                    className="w-full rounded-xl border border-rose-500/80 bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 hover:brightness-110 px-3 py-2 text-left text-white shadow-sm cursor-pointer transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                      <span>🔥 {act.label}</span>
                      <span className="text-[10px] font-semibold text-rose-100">+Chemia 💦</span>
                    </div>
                    <p className="text-[9.5px] text-rose-100/90 mt-0.5">{act.description}</p>
                  </button>
                ))}

                {(
                  [
                    { id: 'sweet', title: 'Słodkie i czułe 🫶', cls: 'border-pink-200 dark:border-pink-800/70 bg-white dark:bg-slate-900 hover:border-pink-400' },
                    { id: 'pleasant', title: 'Miłe i przyjemne ✨', cls: 'border-amber-200 dark:border-amber-800/70 bg-white dark:bg-slate-900 hover:border-amber-400' },
                    { id: 'sexy', title: 'Seksowne i uwodzące 💋', cls: 'border-rose-300 dark:border-rose-800/80 bg-rose-50/70 dark:bg-rose-950/35 hover:border-rose-500' },
                  ] as const
                ).map((group) => {
                  const items = DATING_ROMANTIC_ACTION_SPECS.filter((a) => a.category === group.id);
                  if (items.length === 0) return null;
                  return (
                    <div key={group.id} className="space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {group.title}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => handleRomanticAction(act.id)}
                            title={act.description}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                              act.id === 'hold_hands'
                                ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-500'
                                : `${group.cls} text-slate-800 dark:text-slate-100`
                            }`}
                          >
                            <span>{act.emoji}</span>
                            <span>{act.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}

                {isActiveCompanion && (
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-rose-200/70 dark:border-rose-900/40">
                    {DATING_ROMANTIC_ACTION_SPECS.filter((act) => {
                      if (act.id === 'end_meetup') return true;
                      if (act.id === 'release_hands') {
                        return dp?.activeCompanion?.mode === 'holding_hands';
                      }
                      return false;
                    }).map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => handleRomanticAction(act.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-400 cursor-pointer"
                      >
                        <span>{act.emoji}</span>
                        <span>{act.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Relationship Milestone Proposals */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {match!.stage !== 'relationship' &&
                  match!.stage !== 'engaged' &&
                  match!.stage !== 'cohabiting' &&
                  match!.stage !== 'married' && (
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
                    Zamieszkajcie na stałe 🏠
                  </button>
                )}
                {(match!.stage === 'relationship' ||
                  match!.stage === 'engaged' ||
                  match!.stage === 'cohabiting') && (
                  <button
                    type="button"
                    onClick={() => setShowWeddingPicker((v) => !v)}
                    className="rounded-lg bg-amber-600 hover:bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                  >
                    Weź ślub 💒
                  </button>
                )}
                {(match!.stage === 'relationship' ||
                  match!.stage === 'engaged' ||
                  match!.stage === 'cohabiting' ||
                  match!.stage === 'married') && (
                  <button
                    type="button"
                    onClick={handleTryForBaby}
                    className="rounded-lg bg-pink-600 hover:bg-pink-500 px-2.5 py-1.5 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Baby className="w-3.5 h-3.5" /> Postarajcie się o dziecko
                  </button>
                )}
                {(dp?.pregnancy?.active || (dp?.children?.length ?? 0) > 0) && (
                  <button
                    type="button"
                    onClick={() => setShowFamilyPanel(true)}
                    className="rounded-lg border border-pink-300 dark:border-pink-700 px-2.5 py-1.5 text-[11px] font-semibold text-pink-700 dark:text-pink-300 cursor-pointer"
                  >
                    👶 Rodzina i dzieci ({dp?.children?.length ?? 0})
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

              {showWeddingPicker && match!.stage !== 'married' && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/25 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-800 dark:text-amber-200">
                      Wybierz rodzaj ślubu z {profile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowWeddingPicker(false)}
                      className="text-[10px] text-slate-500 underline cursor-pointer"
                    >
                      Zamknij
                    </button>
                  </div>
                  {DATING_WEDDING_SPECS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleWedding(w.id)}
                      className="w-full text-left rounded-lg border border-amber-200 dark:border-amber-800 bg-white dark:bg-slate-900 hover:border-amber-500 px-2.5 py-2 cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>💒 {w.label}</span>
                        <span className="font-mono text-amber-700 dark:text-amber-300">
                          {formatPLN(w.costPln)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">{w.description}</p>
                    </button>
                  ))}
                </div>
              )}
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
      {showPhotoManager && (
        <DatingNpcPhotoManagerModal
          save={save}
          profile={profile}
          onUpdateSave={onUpdateSave}
          onClose={() => setShowPhotoManager(false)}
        />
      )}
      {showFamilyPanel && (
        <DatingFamilyPanel
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setShowFamilyPanel(false)}
        />
      )}
    </div>
  );
};
