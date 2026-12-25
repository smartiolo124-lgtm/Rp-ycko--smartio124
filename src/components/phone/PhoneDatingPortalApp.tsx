import React, { useMemo, useState } from 'react';
import {
  Baby,
  Ban,
  Bell,
  Briefcase,
  CalendarHeart,
  Camera,
  Compass,
  DollarSign,
  Eye,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { formatPLN } from '../../game/catalog';
import {
  blockOrUnblockMatch,
  canInviteHome,
  clearDismissedCompanionRecall,
  createOrUpdatePlayerProfile,
  DATING_DATE_SPECS,
  DATING_GOAL_SPECS,
  DATING_INTEREST_CHIPS,
  DATING_MAX_AGE,
  DATING_MIN_AGE,
  DATING_TRAIT_SPECS,
  declineMaterialWish,
  deleteDatingConversation,
  deletePlayerDatingProfile,
  dismissDatingCompanion,
  dismissDatingMatchBanner,
  ensureDatingPortalState,
  evaluatePlayerMaterialShowcase,
  exchangePhoneNumber,
  filterDatingProfiles,
  fulfillMaterialWish,
  generateMatchingLikesNow,
  getDatingCatalog,
  getDatingProfileById,
  getDatingProfileCompleteness,
  getDefaultWhoLikesMePrefs,
  getEffectiveNpcPhotos,
  getFeelingLabel,
  getGoalLabel,
  getNpcCurrentScheduleSlot,
  getPartnerRoleLabel,
  getPersonalitySpec,
  getRelationshipStageLabel,
  getSharedGirlProfileHints,
  getTraitLabel,
  isExploitativeMoneySeeker,
  likeDatingProfile,
  markAllDatingNotificationsRead,
  markDatingMatchRead,
  passDatingProfile,
  performRomanticAction,
  proposeDateFromComms,
  resetDatingFilters,
  resetPassedAndRefreshProfiles,
  respondToDateInvite,
  sendDatingChatChoice,
  sendDatingMessage,
  shareWealthOrAssetInChat,
  startHomeVisit,
  summonDatingCompanion,
  toggleDatingTraitFilter,
  triggerExploitativeSeduction,
  updateDatingFilters,
  updateDatingPortalSettings,
  updateWhoLikesMePrefs,
  type DatingGoalId,
  type DatingMatchRecord,
  type DatingProfile,
  type DatingSeekingGender,
  type DatingTabId,
} from '../../game/datingPortal';
import { DATING_PERSONALITY_SPECS } from '../../game/datingTypes';
import type { SaveGame } from '../../game/types';
import { DatingNpcGalleryCarousel, DatingPhotoSurface } from './DatingAvatar';
import { DatingFamilyPanel } from './DatingFamilyPanel';
import { DatingHomeVisitModal } from './DatingHomeVisitModal';
import { DatingNpcDetailModal } from './DatingNpcDetailModal';
import { DatingNpcPhotoManagerModal } from './DatingNpcPhotoManagerModal';
import { DatingPlayerProfileTab } from './DatingProfileSetupModal';

export interface DatingExternalContactJump {
  profileId: string;
  name: string;
  phoneNumber: string;
  mode: 'phone' | 'messages';
}

interface PhoneDatingPortalAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  embeddedInBrowser?: boolean;
  onOpenExternalComms?: (jump: DatingExternalContactJump) => void;
}

export const PhoneDatingPortalApp: React.FC<PhoneDatingPortalAppProps> = ({
  save,
  onUpdateSave,
  embeddedInBrowser = false,
  onOpenExternalComms,
}) => {
  const dp = useMemo(() => ensureDatingPortalState(save), [save]);
  const playerProfile = dp.playerProfile;
  const catalog = useMemo(() => getDatingCatalog(dp.extraSeed), [dp.extraSeed]);
  const materialShowcase = useMemo(() => evaluatePlayerMaterialShowcase(save), [save]);
  const ownedCars = useMemo(
    () => (save.ownedCars || []).filter((c) => !c.confiscatedByPolice),
    [save.ownedCars]
  );

  const [activeTab, setActiveTab] = useState<DatingTabId>(
    playerProfile.isActive ? 'discover' : 'profile'
  );
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [detailProfileId, setDetailProfileId] = useState<string | null>(null);
  const [photoManagerProfileId, setPhotoManagerProfileId] = useState<string | null>(null);
  const [showHomeVisitModal, setShowHomeVisitModal] = useState<boolean>(false);
  const [showFamilyPanel, setShowFamilyPanel] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState('');
  const [showShowcaseDrawer, setShowShowcaseDrawer] = useState(false);
  const [customCashBrag, setCustomCashBrag] = useState<number>(
    Math.min(50000, Math.max(0, Math.round(materialShowcase.totalLiquidPln)))
  );
  const [selectedBragCarId, setSelectedBragCarId] = useState<string>(ownedCars[0]?.id || '');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const matchByProfileId = useMemo(() => {
    const map = new Map<string, DatingMatchRecord>();
    for (const m of dp.matches) map.set(m.profileId, m);
    return map;
  }, [dp.matches]);

  const excludeDiscoveryIds = useMemo(() => {
    const ids = new Set<string>([...dp.likedIds, ...dp.passedIds]);
    for (const m of dp.matches) {
      if (m.stage !== 'none') ids.add(m.profileId);
    }
    return ids;
  }, [dp.likedIds, dp.passedIds, dp.matches]);

  const discoverProfiles = useMemo(
    () => filterDatingProfiles(catalog, dp.filters, { excludeIds: excludeDiscoveryIds }),
    [catalog, dp.filters, excludeDiscoveryIds]
  );

  const incomingLikeProfiles = useMemo(
    () =>
      dp.incomingLikeIds
        .map((id) => catalog.find((p) => p.id === id))
        .filter((p): p is DatingProfile => Boolean(p && !dp.matches.some((m) => m.profileId === p.id && m.stage !== 'none'))),
    [catalog, dp.incomingLikeIds, dp.matches]
  );

  const realMatches = useMemo(
    () => dp.matches.filter((m) => m.stage !== 'none'),
    [dp.matches]
  );

  const activeThreads = useMemo(
    () => realMatches.filter((m) => !m.conversationDeleted),
    [realMatches]
  );

  const unreadMessagesCount = useMemo(
    () => activeThreads.filter((m) => m.unread && !m.blocked).length,
    [activeThreads]
  );

  const unreadNotificationsCount = useMemo(
    () => dp.notifications.filter((n) => n.unread).length,
    [dp.notifications]
  );

  const exchangedContacts = useMemo(
    () => realMatches.filter((m) => m.phoneNumberExchanged && !m.blocked && m.stage !== 'broken_up'),
    [realMatches]
  );

  const selectedMatch = selectedMatchId ? matchByProfileId.get(selectedMatchId) ?? null : null;
  const selectedMatchProfile = selectedMatch
    ? getDatingProfileById(selectedMatch.profileId, dp.extraSeed) ?? null
    : null;

  const detailProfile = detailProfileId
    ? getDatingProfileById(detailProfileId, dp.extraSeed) ?? null
    : null;
  const detailMatch = detailProfile ? matchByProfileId.get(detailProfile.id) : undefined;
  const photoManagerProfile = photoManagerProfileId
    ? getDatingProfileById(photoManagerProfileId, dp.extraSeed) ?? null
    : null;
  const activeCompanionProfile = dp.activeCompanion?.active
    ? getDatingProfileById(dp.activeCompanion.profileId, dp.extraSeed) ?? null
    : null;
  const lastDismissedProfile =
    !dp.activeCompanion?.active && dp.lastDismissedCompanion?.profileId
      ? getDatingProfileById(dp.lastDismissedCompanion.profileId, dp.extraSeed) ?? null
      : null;

  const lastBannerProfile = dp.lastMatchBannerProfileId
    ? getDatingProfileById(dp.lastMatchBannerProfileId, dp.extraSeed) ?? null
    : null;

  const profileCompleteness = useMemo(
    () => getDatingProfileCompleteness(playerProfile),
    [playerProfile]
  );

  const handleOpenChat = (profileId: string) => {
    setSelectedMatchId(profileId);
    setActiveTab('messages');
    setShowShowcaseDrawer(false);
    onUpdateSave(markDatingMatchRead(save, profileId));
  };

  const handleSendChat = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedMatch || !chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    onUpdateSave(sendDatingMessage(save, selectedMatch.profileId, text));
  };

  const currentCard = discoverProfiles[0] || null;

  return (
    <div
      className={`flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 relative overflow-hidden ${
        embeddedInBrowser ? 'rounded-xl border border-slate-200 dark:border-slate-800' : ''
      }`}
    >
      {/* COMPACT TOP HEADER (<= 46px) */}
      <header className="h-11 px-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
          <span className="font-display text-sm font-extrabold tracking-tight truncate">
            Blisko.pl
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowFamilyPanel(true)}
            aria-label="Rodzina i dzieci"
            title="Rodzina, dzieci i wspólny majątek"
            className="relative h-8 w-8 rounded-lg flex items-center justify-center text-pink-600 dark:text-pink-400 hover:bg-pink-50 dark:hover:bg-pink-950/40 cursor-pointer"
          >
            <Baby className="w-4 h-4" />
            {(dp.pregnancy?.active || (dp.children?.length ?? 0) > 0) && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-pink-600 text-[9px] font-bold text-white flex items-center justify-center font-mono">
                {dp.pregnancy?.active ? '!' : dp.children?.length ?? 0}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('notifications');
              onUpdateSave(markAllDatingNotificationsRead(save));
            }}
            aria-label="Powiadomienia"
            className={`relative h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer ${
              activeTab === 'notifications'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-600 text-[9px] font-bold text-white flex items-center justify-center font-mono">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contacts')}
            aria-label="Kontakty"
            className={`h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer ${
              activeTab === 'contacts'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Phone className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            aria-label="Ustawienia"
            className={`h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Active Home Visit Quick Banner */}
      {dp.activeHomeVisit?.active && (
        <button
          type="button"
          onClick={() => setShowHomeVisitModal(true)}
          className="px-3 py-1.5 bg-rose-600 text-white text-[11px] font-semibold flex items-center justify-between gap-2 shrink-0 cursor-pointer"
        >
          <span className="truncate flex items-center gap-1.5">
            <Home className="w-3.5 h-3.5 shrink-0" />
            Wizyta w domu trwa: {getDatingProfileById(dp.activeHomeVisit.profileId, dp.extraSeed)?.name}
          </span>
          <span className="underline shrink-0">Otwórz pokój →</span>
        </button>
      )}

      {/* Active Live Companion Banner */}
      {dp.activeCompanion?.active && activeCompanionProfile && !dp.activeHomeVisit?.active && (
        <div className="px-3 py-1.5 bg-pink-600/95 text-white text-[11px] font-semibold flex items-center justify-between gap-2 shrink-0">
          <span className="truncate flex items-center gap-1.5">
            <span>{dp.activeCompanion.mode === 'holding_hands' ? '🤝' : dp.activeCompanion.mode === 'hugging' ? '🤗' : '❤️'}</span>
            {getPartnerRoleLabel(activeCompanionProfile, matchByProfileId.get(activeCompanionProfile.id)?.stage)}:{' '}
            {activeCompanionProfile.name} obok Ciebie
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                const act = dp.activeCompanion?.mode === 'holding_hands' ? 'release_hands' : 'hold_hands';
                const res = performRomanticAction(save, activeCompanionProfile.id, act);
                onUpdateSave(res.nextState);
                showToast(res.reactionText);
              }}
              className="rounded-md bg-white/20 hover:bg-white/30 px-2 py-0.5 text-[10px] font-bold cursor-pointer"
            >
              {dp.activeCompanion.mode === 'holding_hands' ? 'Puść' : 'Za rękę'}
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateSave(dismissDatingCompanion(save));
              }}
              className="rounded-md bg-black/25 hover:bg-black/40 px-1.5 py-0.5 text-[10px] cursor-pointer"
              title="Pożegnaj"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* In-App Companion Recall Banner after quiet farewell */}
      {!dp.activeCompanion?.active && lastDismissedProfile && !dp.activeHomeVisit?.active && (
        <div className="px-3 py-1.5 bg-gradient-to-r from-rose-700/95 to-pink-600/95 text-white text-[11px] font-semibold flex items-center justify-between gap-2 shrink-0">
          <span className="truncate flex items-center gap-1.5">
            <span>❤️</span>
            <span className="truncate">
              Pożegnano: {lastDismissedProfile.name}
            </span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                const res = summonDatingCompanion(save, lastDismissedProfile.id, 'walking');
                onUpdateSave(res.nextState);
                showToast(res.feedback);
              }}
              className="rounded-md bg-white text-rose-700 hover:bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
            >
              Przywołaj z powrotem
            </button>
            <button
              type="button"
              onClick={() => onUpdateSave(clearDismissedCompanionRecall(save))}
              className="rounded-md bg-black/25 hover:bg-black/40 px-1.5 py-0.5 text-[10px] cursor-pointer"
              title="Ukryj przywołanie"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Toast Banner */}
      {toastMsg && (
        <div className="mx-3 mt-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3 py-2 text-[11px] font-medium shadow-md shrink-0">
          {toastMsg}
        </div>
      )}

      {/* Match Banner */}
      {lastBannerProfile && (
        <div className="mx-3 mt-2 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 text-white p-3 flex items-center justify-between gap-2 shrink-0 shadow-sm">
          <div className="min-w-0">
            <p className="text-xs font-extrabold">Nowe dopasowanie: {lastBannerProfile.name}!</p>
            <p className="text-[11px] text-white/90 truncate">Otwórz czat i zacznij rozmowę.</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onUpdateSave(dismissDatingMatchBanner(save));
                handleOpenChat(lastBannerProfile.id);
              }}
              className="rounded-lg bg-white text-rose-600 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
            >
              Napisz
            </button>
            <button
              type="button"
              onClick={() => onUpdateSave(dismissDatingMatchBanner(save))}
              className="p-1 text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN SCROLLABLE VIEWPORT */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {!playerProfile.isActive && activeTab !== 'profile' && activeTab !== 'settings' ? (
          <div className="p-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-3">
              <User className="w-8 h-8 mx-auto text-rose-500" />
              <h3 className="text-sm font-bold">Nie masz aktywnego profilu randkowego</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Utwórz własny profil na Blisko.pl, wybierz zdjęcia i określ kogo szukasz.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Przejdź do tworzenia profilu
              </button>
            </div>
          </div>
        ) : activeTab === 'discover' ? (
          /* ================= 1. ODKRYWAJ ================= */
          <div className="p-3 space-y-3 pb-4">
            {/* Quick Seeking & Reset strip */}
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1 min-w-0">
                {(
                  [
                    { id: 'women', label: 'Kobiety' },
                    { id: 'men', label: 'Mężczyźni' },
                    { id: 'any', label: 'Wszyscy' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      onUpdateSave(updateDatingFilters(save, { seekingGender: g.id }))
                    }
                    className={`rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap cursor-pointer ${
                      dp.filters.seekingGender === g.id
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[10px] text-slate-500 shrink-0 tabular-nums">
                {discoverProfiles.length} os.
              </span>
            </div>

            {currentCard ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
                <DatingNpcGalleryCarousel
                  photos={getEffectiveNpcPhotos(dp, currentCard)}
                  palette={currentCard.avatarPalette}
                  isMale={currentCard.gender === 'man'}
                  name={currentCard.name}
                  heightClass={embeddedInBrowser ? 'h-72' : 'h-60'}
                />

                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold truncate">
                        {currentCard.name}, <span className="font-mono tabular-nums">{currentCard.age}</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                        <MapPin className="w-3 h-3 shrink-0" /> {currentCard.city}
                        <span>·</span>
                        <Briefcase className="w-3 h-3 shrink-0" /> {currentCard.job}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPhotoManagerProfileId(currentCard.id)}
                        title="Dodaj własne prywatne zdjęcia tej osoby"
                        className="h-8 w-8 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-center text-rose-600 dark:text-rose-300 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailProfileId(currentCard.id)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                      >
                        Pełny profil
                      </button>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 line-clamp-3">
                    {currentCard.bio}
                  </p>

                  {/* Quiet unboxed metadata line */}
                  <div className="flex items-center flex-wrap gap-1.5 text-[10px]">
                    {(() => {
                      const pSpec = getPersonalitySpec(currentCard.personalityType);
                      return (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/12 border border-rose-400/35 px-2 py-0.5 font-bold text-rose-700 dark:text-rose-300">
                          {pSpec.emoji} {pSpec.label}
                        </span>
                      );
                    })()}
                    <span className="text-slate-500 dark:text-slate-400">
                      Cel: <strong className="text-slate-700 dark:text-slate-200">{getGoalLabel(currentCard.goal)}</strong>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {currentCard.interests.slice(0, 4).join(' · ')}
                  </p>

                  {getSharedGirlProfileHints(playerProfile, currentCard).length > 0 && (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Wspólne punkty: {getSharedGirlProfileHints(playerProfile, currentCard).join(' · ')}
                    </p>
                  )}

                  {/* Swipe / Like Action Bar (>=44px tap targets) */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onUpdateSave(passDatingProfile(save, currentCard.id))}
                      className="h-11 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Pomiń
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailProfileId(currentCard.id)}
                      className="h-11 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/35 flex items-center justify-center gap-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" /> Szczegóły
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = likeDatingProfile(save, currentCard.id);
                        onUpdateSave(res.nextState);
                        if (!res.matched) {
                          showToast(`Polubiono profil: ${res.profileName}`);
                        }
                      }}
                      className="h-11 rounded-xl bg-rose-600 hover:bg-rose-500 flex items-center justify-center gap-1 text-xs font-bold text-white cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-white" /> Polub
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-3">
                <Compass className="w-8 h-8 mx-auto text-slate-400" />
                <p className="text-sm font-bold">Przejrzano wszystkich w obecnych filtrach</p>
                <p className="text-xs text-slate-500">
                  Zresetuj pominięte profile lub odśwież pulę nowych osób w ustawieniach.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSave(resetPassedAndRefreshProfiles(save))}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Nowa pula osób
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 text-xs font-semibold cursor-pointer"
                  >
                    Filtry
                  </button>
                </div>
              </div>
            )}

            {/* Quick scrollable preview strip of next profiles */}
            {discoverProfiles.length > 1 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  W pobliżu i kolejne profile
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {discoverProfiles.slice(1, 7).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setDetailProfileId(p.id)}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden text-left hover:border-rose-400 transition-colors cursor-pointer"
                    >
                      <div className="h-28 relative">
                        <DatingPhotoSurface
                          url={getEffectiveNpcPhotos(dp, p)[0]?.url}
                          palette={p.avatarPalette}
                          isMale={p.gender === 'man'}
                          alt={p.name}
                          className="w-full h-full"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-950/85 to-transparent" />
                        <p className="absolute bottom-1.5 left-2 right-2 text-xs font-bold text-white truncate">
                          {p.name}, {p.age}
                        </p>
                      </div>
                      <div className="px-2 py-1.5 text-[10px] text-slate-500 truncate">
                        {p.city} · {p.job}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : activeTab === 'likes' ? (
          /* ================= 2. POLUBIENIA ================= */
          <div className="p-3 space-y-4">
            {/* Kto ma mnie polubić? — target audience selector */}
            {(() => {
              const prefs = dp.whoLikesMe || getDefaultWhoLikesMePrefs(save);
              return (
                <div className="rounded-2xl border border-rose-300/60 dark:border-rose-900/60 bg-white dark:bg-slate-900 p-3 space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-extrabold text-rose-700 dark:text-rose-300">
                        🎯 Kto ma mnie polubić?
                      </h3>
                      <p className="text-[10px] text-slate-500">
                        Wybierz wiek, hobby i charaktery osób, które mają wysyłać Ci lajki.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <select
                      value={prefs.seekingGender}
                      onChange={(e) =>
                        onUpdateSave(
                          updateWhoLikesMePrefs(save, {
                            seekingGender: e.target.value as DatingSeekingGender,
                          })
                        )
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-1 text-[10px]"
                    >
                      <option value="women">Kobiety</option>
                      <option value="men">Mężczyźni</option>
                      <option value="any">Dowolna</option>
                    </select>
                    <label className="flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-1 text-[10px]">
                      <span className="text-slate-400">Od</span>
                      <input
                        type="number"
                        min={DATING_MIN_AGE}
                        max={DATING_MAX_AGE}
                        value={prefs.minAge}
                        onChange={(e) =>
                          onUpdateSave(updateWhoLikesMePrefs(save, { minAge: Number(e.target.value) || 18 }))
                        }
                        className="w-full bg-transparent font-mono focus:outline-none"
                      />
                    </label>
                    <label className="flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-1.5 py-1 text-[10px]">
                      <span className="text-slate-400">Do</span>
                      <input
                        type="number"
                        min={DATING_MIN_AGE}
                        max={DATING_MAX_AGE}
                        value={prefs.maxAge}
                        onChange={(e) =>
                          onUpdateSave(updateWhoLikesMePrefs(save, { maxAge: Number(e.target.value) || 35 }))
                        }
                        className="w-full bg-transparent font-mono focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Charaktery</span>
                    <div className="flex flex-wrap gap-1">
                      {DATING_PERSONALITY_SPECS.map((ps) => {
                        const active = prefs.preferredPersonalities.includes(ps.id);
                        return (
                          <button
                            key={ps.id}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? prefs.preferredPersonalities.filter((id) => id !== ps.id)
                                : [...prefs.preferredPersonalities, ps.id];
                              onUpdateSave(updateWhoLikesMePrefs(save, { preferredPersonalities: next }));
                            }}
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                              active
                                ? 'border-rose-500 bg-rose-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {ps.emoji} {ps.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Zainteresowania i hobby</span>
                    <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                      {DATING_INTEREST_CHIPS.map((h) => {
                        const active = prefs.preferredInterests.includes(h);
                        return (
                          <button
                            key={h}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? prefs.preferredInterests.filter((x) => x !== h)
                                : [...prefs.preferredInterests, h];
                              onUpdateSave(updateWhoLikesMePrefs(save, { preferredInterests: next }));
                            }}
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
                              active
                                ? 'border-indigo-500 bg-indigo-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {h}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const res = generateMatchingLikesNow(save, 5);
                      onUpdateSave(res.nextState);
                      showToast(res.feedback);
                    }}
                    className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 py-2 text-[11px] font-extrabold text-white cursor-pointer"
                  >
                    ❤️ Przyciągnij pasujące osoby teraz
                  </button>
                </div>
              );
            })()}

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Osoby zainteresowane Tobą ({incomingLikeProfiles.length})
              </h3>
              {incomingLikeProfiles.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center text-xs text-slate-500">
                  Na razie brak nowych oczekujących polubień. Ustaw preferencje powyżej i kliknij „Przyciągnij pasujące osoby teraz”.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {incomingLikeProfiles.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900 p-3 flex items-center gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => setDetailProfileId(p.id)}
                        className="w-16 h-16 rounded-xl overflow-hidden shrink-0 cursor-pointer"
                      >
                        <DatingPhotoSurface
                          url={getEffectiveNpcPhotos(dp, p)[0]?.url}
                          palette={p.avatarPalette}
                          isMale={p.gender === 'man'}
                          alt={p.name}
                          className="w-full h-full"
                        />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold truncate">
                          {p.name}, {p.age} · {p.city}
                        </p>
                        <p className="text-[10px] text-rose-600 dark:text-rose-300 font-semibold truncate">
                          {getPersonalitySpec(p.personalityType).emoji} {getPersonalitySpec(p.personalityType).label} · {p.job}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {p.interests.slice(0, 3).join(' · ')}
                        </p>
                        <div className="flex gap-1.5 mt-2">
                          <button
                            type="button"
                            onClick={() => {
                              const res = likeDatingProfile(save, p.id);
                              onUpdateSave(res.nextState);
                              handleOpenChat(p.id);
                            }}
                            className="flex-1 rounded-lg bg-rose-600 hover:bg-rose-500 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                          >
                            Odwzajemnij ❤️
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateSave(passDatingProfile(save, p.id))}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[11px] cursor-pointer"
                          >
                            Odrzuć
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Twoje wysłane polubienia ({dp.likedIds.length})
              </h3>
              {dp.likedIds.length === 0 ? (
                <p className="text-xs text-slate-500">Jeszcze nikogo nie polubiłeś.</p>
              ) : (
                <div className="space-y-1.5">
                  {dp.likedIds.map((id) => {
                    const p = getDatingProfileById(id, dp.extraSeed);
                    if (!p) return null;
                    const matched = realMatches.some((m) => m.profileId === id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDetailProfileId(id)}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {p.name}, {p.age} · {p.city}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">{p.wealthLabel}</p>
                        </div>
                        <span
                          className={`text-[10px] font-semibold shrink-0 ${
                            matched ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        >
                          {matched ? 'Dopasowanie ✓' : 'Oczekuje'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'matches' ? (
          /* ================= 3. DOPASOWANIA ================= */
          <div className="p-3 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Dopasowania i relacje ({realMatches.length})
            </h3>
            {realMatches.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-2">
                <Users className="w-7 h-7 mx-auto text-slate-400" />
                <p className="text-xs font-semibold">Brak dopasowań</p>
                <p className="text-[11px] text-slate-500">
                  Przeglądaj profile w „Odkrywaj” lub zaakceptuj osoby z zakładki „Polubienia”.
                </p>
              </div>
            ) : (
              realMatches.map((m) => {
                const p = getDatingProfileById(m.profileId, dp.extraSeed);
                if (!p) return null;
                return (
                  <div
                    key={m.profileId}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setDetailProfileId(p.id)}
                        className="w-14 h-14 rounded-xl overflow-hidden shrink-0 cursor-pointer"
                      >
                        <DatingPhotoSurface
                          url={getEffectiveNpcPhotos(dp, p)[0]?.url}
                          palette={p.avatarPalette}
                          isMale={p.gender === 'man'}
                          alt={p.name}
                          className="w-full h-full"
                        />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold truncate">
                            {p.name}, {p.age} · {p.city}
                          </p>
                          <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                            {getRelationshipStageLabel(m.stage)}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">
                          Moje odczucie: <strong>{getFeelingLabel(m.playerPerspective.feeling)}</strong>
                        </p>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5 tabular-nums">
                          Symp {m.stats.sympathy}% · Zauf {m.stats.trust}% · Atrakc {m.stats.attraction}% · Zazdr {m.stats.jealousy}%
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenChat(p.id)}
                        className="rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        Czat
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = summonDatingCompanion(save, p.id, 'walking');
                          onUpdateSave(res.nextState);
                          showToast(res.feedback);
                        }}
                        className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        ❤️ Spotkaj na żywo
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailProfileId(p.id)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 py-1.5 text-[11px] font-semibold cursor-pointer"
                      >
                        Profil / Gesty
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = startHomeVisit(save, p.id);
                          if (res.started) {
                            onUpdateSave(res.nextState);
                            setShowHomeVisitModal(true);
                          } else {
                            showToast(res.feedback);
                          }
                        }}
                        className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 py-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-200 cursor-pointer"
                      >
                        🏠 Do domu
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : activeTab === 'messages' ? (
          /* ================= 4. WIADOMOŚCI ================= */
          selectedMatch && selectedMatchProfile ? (
            <div className="flex flex-col h-full">
              {/* Thread Top Subbar */}
              <div className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedMatchId(null)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold cursor-pointer"
                  >
                    ← Lista
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailProfileId(selectedMatchProfile.id)}
                    className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                  >
                    <div className="h-8 w-8 rounded-lg overflow-hidden shrink-0 border border-rose-300/60">
                      <DatingPhotoSurface
                        url={getEffectiveNpcPhotos(dp, selectedMatchProfile)[0]?.url}
                        palette={selectedMatchProfile.avatarPalette}
                        isMale={selectedMatchProfile.gender === 'man'}
                        alt={selectedMatchProfile.name}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate hover:underline">
                        {selectedMatchProfile.name}, {selectedMatchProfile.age}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {getNpcCurrentScheduleSlot(selectedMatchProfile, save.currentTimeMinutes).activity}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPhotoManagerProfileId(selectedMatchProfile.id)}
                    title="Prywatne zdjęcia tej osoby"
                    className="h-8 w-8 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-center text-rose-600 dark:text-rose-300 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = exchangePhoneNumber(save, selectedMatchProfile.id);
                      onUpdateSave(res.nextState);
                      showToast(res.feedback);
                    }}
                    title={
                      selectedMatch.phoneNumberExchanged
                        ? `Numer: ${selectedMatch.phoneNumber}`
                        : 'Wymień się numerem telefonu'
                    }
                    className={`h-8 px-2 rounded-lg border text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                      selectedMatch.phoneNumberExchanged
                        ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    {selectedMatch.phoneNumberExchanged ? 'Nr ✓' : 'Nr'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSave(
                        blockOrUnblockMatch(save, selectedMatchProfile.id, !selectedMatch.blocked)
                      )
                    }
                    title={selectedMatch.blocked ? 'Odblokuj' : 'Zablokuj'}
                    className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                      selectedMatch.blocked
                        ? 'border-rose-500 bg-rose-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSave(deleteDatingConversation(save, selectedMatchProfile.id));
                      setSelectedMatchId(null);
                    }}
                    title="Usuń historię rozmowy"
                    className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {selectedMatch.argumentActive && (
                <div className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900 text-[11px] text-amber-900 dark:text-amber-200 shrink-0">
                  ⚠️ Aktywna kłótnia: {selectedMatch.argumentReason || 'Napięcie w relacji — przeproś lub wyjaśnij sprawę w wiadomości.'}
                </div>
              )}

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {selectedMatch.messages.map((msg) => {
                  const mine = msg.sender === 'player';
                  const sys = msg.sender === 'system';
                  if (sys) {
                    return (
                      <div key={msg.id} className="text-center py-1">
                        <span className="inline-block rounded-lg bg-slate-200/70 dark:bg-slate-800 px-2.5 py-1 text-[10px] text-slate-600 dark:text-slate-300">
                          {msg.text}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                          mine
                            ? 'bg-rose-600 text-white rounded-br-sm'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {msg.attachmentPhotoUrl && (
                          <div className="mb-1.5 rounded-lg overflow-hidden border border-white/20">
                            <img
                              src={msg.attachmentPhotoUrl}
                              alt={msg.attachmentLabel || 'Załącznik'}
                              referrerPolicy="no-referrer"
                              className="w-full h-24 object-cover"
                            />
                            {msg.attachmentLabel && (
                              <p className="px-2 py-1 text-[10px] font-semibold bg-black/30">
                                {msg.attachmentLabel}
                              </p>
                            )}
                          </div>
                        )}
                        <p>{msg.text}</p>
                      </div>
                      <span className="text-[9px] text-slate-400 mt-0.5 px-1 font-mono">
                        {msg.timeLabel}
                        {mine && msg.statusNote ? ` · ${msg.statusNote}` : ''}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Guided Choice Prompts if step < 3 */}
              {!selectedMatch.blocked &&
                selectedMatch.chatStep < selectedMatchProfile.chatSteps.length && (
                  <div className="px-3 py-1.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto shrink-0">
                    {selectedMatchProfile.chatSteps[selectedMatch.chatStep].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSave(
                            sendDatingChatChoice(save, selectedMatchProfile.id, opt.id)
                          )
                        }
                        className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-rose-400 px-2.5 py-1.5 text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

              {/* Brag / Material Showcase Drawer */}
              {showShowcaseDrawer && !selectedMatch.blocked && (
                <div className="px-3 py-2.5 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2 text-[11px] shrink-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Pochwal się statusem / majątkiem w czacie</span>
                    <button
                      type="button"
                      onClick={() => setShowShowcaseDrawer(false)}
                      className="text-slate-500 underline cursor-pointer"
                    >
                      Zamknij
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, Math.round(materialShowcase.totalLiquidPln))}
                      value={customCashBrag}
                      onChange={(e) => setCustomCashBrag(Number(e.target.value) || 0)}
                      className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSave(
                          shareWealthOrAssetInChat(
                            save,
                            selectedMatchProfile.id,
                            'cash',
                            customCashBrag
                          )
                        );
                        setShowShowcaseDrawer(false);
                      }}
                      className="flex-1 rounded-lg bg-emerald-600 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Pokaż kwotę ({formatPLN(customCashBrag)})
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ownedCars.length > 0 && (
                      <div className="flex items-center gap-1 w-full">
                        <select
                          value={selectedBragCarId}
                          onChange={(e) => setSelectedBragCarId(e.target.value)}
                          className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-[11px]"
                        >
                          {ownedCars.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.config.brand} {c.config.modelName} ({c.config.hp} KM)
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSave(
                              shareWealthOrAssetInChat(
                                save,
                                selectedMatchProfile.id,
                                'car',
                                undefined,
                                selectedBragCarId
                              )
                            );
                            setShowShowcaseDrawer(false);
                          }}
                          className="rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-2.5 py-1 font-bold shrink-0 cursor-pointer"
                        >
                          Pokaż auto
                        </button>
                      </div>
                    )}
                    {materialShowcase.hasOwnHome && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSave(
                            shareWealthOrAssetInChat(save, selectedMatchProfile.id, 'home')
                          );
                          setShowShowcaseDrawer(false);
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-semibold cursor-pointer"
                      >
                        🏠 Pochwal się mieszkaniem
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateSave(
                          shareWealthOrAssetInChat(save, selectedMatchProfile.id, 'achievement')
                        );
                        setShowShowcaseDrawer(false);
                      }}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 font-semibold cursor-pointer"
                    >
                      ✨ Osiągnięcia
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Topic Chips + Composer */}
              {selectedMatch.blocked ? (
                <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                  Zablokowałeś tę osobę. Odblokuj w prawym górnym rogu, aby pisać dalej.
                </div>
              ) : (
                <div className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
                  {/* Pending Date Invite Banner */}
                  {selectedMatch.pendingDateInvite && (() => {
                    const inv = selectedMatch.pendingDateInvite;
                    const spec = DATING_DATE_SPECS.find((d) => d.id === inv.dateType);
                    return (
                      <div className="rounded-xl border border-rose-400/70 bg-rose-50 dark:bg-rose-950/45 p-2.5 space-y-1.5 text-[11px]">
                        <p className="font-bold text-rose-800 dark:text-rose-200">
                          📅 {selectedMatchProfile.name} proponuje randkę: {spec?.label || inv.dateType}
                        </p>
                        <p className="text-[10px] text-slate-700 dark:text-slate-200">{inv.message}</p>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const res = respondToDateInvite(save, selectedMatchProfile.id, true);
                              onUpdateSave(res.nextState);
                              showToast(res.summaryText);
                            }}
                            className="flex-1 rounded-lg bg-rose-600 hover:bg-rose-500 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                          >
                            Przyjmij randkę ❤️
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = respondToDateInvite(save, selectedMatchProfile.id, false);
                              onUpdateSave(res.nextState);
                              showToast(res.summaryText);
                            }}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-[10px] font-semibold cursor-pointer"
                          >
                            Odrzuć
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Pending Material Wish Banner (Exploitative Gold-Digger Seduction) */}
                  {selectedMatch.pendingMaterialWish && (() => {
                    const wish = selectedMatch.pendingMaterialWish;
                    return (
                      <div className="rounded-xl border border-amber-400/80 bg-gradient-to-br from-amber-50 to-rose-50 dark:from-amber-950/50 dark:to-rose-950/40 p-2.5 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-amber-900 dark:text-amber-200">
                            {wish.emoji} {wish.label}
                          </span>
                          <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                            {formatPLN(wish.costPln)}
                          </span>
                        </div>
                        <p className="text-[10px] italic text-slate-700 dark:text-slate-200">
                          „{wish.seductivePitch}”
                        </p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const res = fulfillMaterialWish(save, selectedMatchProfile.id, 'bank');
                              onUpdateSave(res.nextState);
                              showToast(res.feedback);
                            }}
                            className="flex-1 rounded-lg bg-rose-600 hover:bg-rose-500 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                          >
                            Spełnij ❤️💸 (Konto)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = fulfillMaterialWish(save, selectedMatchProfile.id, 'cash');
                              onUpdateSave(res.nextState);
                              showToast(res.feedback);
                            }}
                            className="rounded-lg bg-amber-600 hover:bg-amber-500 px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                          >
                            Gotówka
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = declineMaterialWish(save, selectedMatchProfile.id);
                              onUpdateSave(res.nextState);
                              showToast(res.feedback);
                            }}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-[10px] font-semibold cursor-pointer"
                          >
                            Odmów
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {isExploitativeMoneySeeker(selectedMatchProfile, selectedMatch) &&
                      !selectedMatch.pendingMaterialWish && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = triggerExploitativeSeduction(save, selectedMatchProfile.id);
                            onUpdateSave(res.nextState);
                            showToast(res.feedback);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-400 dark:border-amber-600 bg-gradient-to-r from-amber-500 to-rose-500 px-2 py-1 text-[10px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          💎 Zobacz zachciankę
                        </button>
                      )}
                    {!selectedMatch.phoneNumberExchanged ? (
                      <button
                        type="button"
                        onClick={() => {
                          const res = exchangePhoneNumber(save, selectedMatchProfile.id);
                          onUpdateSave(res.nextState);
                          showToast(res.feedback);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/45 px-2 py-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <PhoneCall className="w-3 h-3" /> Zapytaj o numer
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const res = proposeDateFromComms(
                            save,
                            selectedMatchProfile.id,
                            'npc_choice',
                            'blisko',
                            'npc'
                          );
                          onUpdateSave(res.nextState);
                          showToast(res.summaryText);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-fuchsia-400 dark:border-fuchsia-700 bg-fuchsia-50 dark:bg-fuchsia-950/40 px-2 py-1 text-[10px] font-bold text-fuchsia-800 dark:text-fuchsia-200 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        🎲 Niech zaproponuje randkę
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowShowcaseDrawer((s) => !s)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 px-2 py-1 text-[10px] font-semibold text-amber-800 dark:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <DollarSign className="w-3 h-3" /> Status / Auto / Dom
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSave(
                          sendDatingMessage(
                            save,
                            selectedMatchProfile.id,
                            'Czego właściwie szukasz na Blisko.pl i jakie masz zamiary?',
                            { instant: true }
                          )
                        )
                      }
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Zapytaj o intencje
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = summonDatingCompanion(save, selectedMatchProfile.id, 'walking');
                        onUpdateSave(res.nextState);
                        showToast(res.feedback);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-pink-300 dark:border-pink-800 bg-pink-50 dark:bg-pink-950/35 px-2 py-1 text-[10px] font-semibold text-pink-700 dark:text-pink-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Users className="w-3 h-3" /> Spotkaj na żywo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = performRomanticAction(save, selectedMatchProfile.id, 'hold_hands');
                        onUpdateSave(res.nextState);
                        showToast(res.reactionText);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 px-2 py-1 text-[10px] font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      🤝 Za rękę
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailProfileId(selectedMatchProfile.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-2 py-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CalendarHeart className="w-3 h-3" /> Randka / Wizyta
                    </button>
                  </div>

                  {/* Quick Replies */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {[
                      'Jadę po Ciebie!',
                      'Mam korki, spóźnię się',
                      'Zaraz będę!',
                      'Wpadniesz do mnie?',
                      'Hej, jak mija dzień?',
                      'Nie mogę się doczekać spotkania!',
                    ].map((quick) => (
                      <button
                        key={quick}
                        type="button"
                        onClick={() =>
                          onUpdateSave(
                            sendDatingMessage(save, selectedMatchProfile.id, quick, {
                              instant: true,
                            })
                          )
                        }
                        className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 px-2 py-1 text-[10px] font-medium text-rose-800 dark:text-rose-200 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        {quick}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleSendChat} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={`Napisz do ${selectedMatchProfile.name}...`}
                      className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs focus:outline-none focus:border-rose-500"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim()}
                      className="h-9 w-9 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
                      aria-label="Wyślij"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            /* Threads List */
            <div className="p-3 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Wiadomości ({activeThreads.length})
              </h3>
              {activeThreads.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-2">
                  <MessageCircle className="w-7 h-7 mx-auto text-slate-400" />
                  <p className="text-xs font-semibold">Brak otwartych rozmów</p>
                  <p className="text-[11px] text-slate-500">
                    Zdobądź pierwsze dopasowanie w Odkrywaj lub Polubieniach, aby rozpocząć czat.
                  </p>
                </div>
              ) : (
                activeThreads.map((m) => {
                  const p = getDatingProfileById(m.profileId, dp.extraSeed);
                  if (!p) return null;
                  const last = m.messages[m.messages.length - 1];
                  return (
                    <button
                      key={m.profileId}
                      type="button"
                      onClick={() => handleOpenChat(m.profileId)}
                      className={`w-full rounded-2xl border p-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                        m.unread
                          ? 'border-rose-300 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                        <DatingPhotoSurface
                          url={getEffectiveNpcPhotos(dp, p)[0]?.url}
                          palette={p.avatarPalette}
                          isMale={p.gender === 'man'}
                          alt={p.name}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold truncate">
                            {p.name}, {p.age}
                            {m.blocked ? ' (Zablokowano)' : ''}
                          </p>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {last?.timeLabel || m.matchedDate}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {m.pendingReply
                            ? 'Pisze odpowiedź...'
                            : last?.text || 'Rozpocznij rozmowę'}
                        </p>
                      </div>
                      {m.unread && (
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )
        ) : activeTab === 'profile' ? (
          /* ================= 5. MÓJ PROFIL ================= */
          <div className="space-y-3">
            {playerProfile.isActive && (
              <div className="mx-3 mt-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">
                    {playerProfile.displayName}, {playerProfile.age} · {playerProfile.city}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-rose-600 tabular-nums">
                    {profileCompleteness.percent}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-rose-600 rounded-full"
                    style={{ width: `${profileCompleteness.percent}%` }}
                  />
                </div>
                {playerProfile.showWealthBadge && (
                  <p className="text-[11px] text-slate-500 truncate">
                    Status: {formatPLN(materialShowcase.totalLiquidPln)}
                    {materialShowcase.bestCar && playerProfile.showCarShowcase
                      ? ` · Auto: ${materialShowcase.bestCar.label}`
                      : ''}
                    {materialShowcase.hasOwnHome && playerProfile.showHomeShowcase
                      ? ` · Własny/wynajęty lokal`
                      : ''}
                  </p>
                )}
              </div>
            )}
            <DatingPlayerProfileTab save={save} onUpdateSave={onUpdateSave} />
          </div>
        ) : activeTab === 'notifications' ? (
          /* ================= 6. POWIADOMIENIA ================= */
          <div className="p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Powiadomienia ({dp.notifications.length})
              </h3>
              {dp.notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUpdateSave(markAllDatingNotificationsRead(save))}
                  className="text-[11px] font-semibold text-rose-600 cursor-pointer"
                >
                  Oznacz jako przeczytane
                </button>
              )}
            </div>
            {dp.notifications.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">Brak powiadomień.</p>
            ) : (
              dp.notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (n.profileId) {
                      if (n.type === 'like_received') setActiveTab('likes');
                      else if (n.type === 'message' || n.type === 'match' || n.type === 'jealousy' || n.type === 'argument') {
                        handleOpenChat(n.profileId);
                      } else {
                        setDetailProfileId(n.profileId);
                      }
                    }
                  }}
                  className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{n.title}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {n.timeLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">{n.body}</p>
                </button>
              ))
            )}
          </div>
        ) : activeTab === 'contacts' ? (
          /* ================= 7. KONTAKTY ================= */
          <div className="p-3 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Wymienione numery telefonu ({exchangedContacts.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Gdy poznasz osobę bliżej na Blisko.pl i wymienicie się numerami w czacie, pojawi się tutaj oraz w aplikacji Telefon i SMS.
            </p>
            {exchangedContacts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center text-xs text-slate-500">
                Brak zapisanych numerów. Kliknij „Nr” w rozmowie na czacie po zbudowaniu relacji.
              </div>
            ) : (
              exchangedContacts.map((m) => {
                const p = getDatingProfileById(m.profileId, dp.extraSeed);
                if (!p) return null;
                return (
                  <div
                    key={m.profileId}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">
                        {p.name} ({p.city})
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">{m.phoneNumber}</p>
                      <p className="text-[10px] text-rose-600 dark:text-rose-400">
                        {getRelationshipStageLabel(m.stage)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onOpenExternalComms && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenExternalComms({
                                profileId: p.id,
                                name: `${p.name} (${p.city})`,
                                phoneNumber: m.phoneNumber,
                                mode: 'phone',
                              })
                            }
                            className="h-9 px-2.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <PhoneCall className="w-3.5 h-3.5" /> Zadzwoń
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenExternalComms({
                                profileId: p.id,
                                name: `${p.name} (${p.city})`,
                                phoneNumber: m.phoneNumber,
                                mode: 'messages',
                              })
                            }
                            className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold cursor-pointer"
                          >
                            SMS
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenChat(p.id)}
                        className="h-9 px-2.5 rounded-lg border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-600 cursor-pointer"
                      >
                        Apka
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* ================= 8. USTAWIENIA ================= */
          <div className="p-3 space-y-3 text-xs pb-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Filtry wyszukiwania
                </h3>
                <button
                  type="button"
                  onClick={() => onUpdateSave(resetDatingFilters(save))}
                  className="text-[11px] text-rose-600 font-semibold cursor-pointer"
                >
                  Resetuj
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-500">Szukaj płci</span>
                  <select
                    value={dp.filters.seekingGender}
                    onChange={(e) =>
                      onUpdateSave(
                        updateDatingFilters(save, {
                          seekingGender: e.target.value as DatingSeekingGender,
                        })
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs"
                  >
                    <option value="women">Kobiety</option>
                    <option value="men">Mężczyźni</option>
                    <option value="any">Dowolna</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-500">Cel relacji</span>
                  <select
                    value={dp.filters.goalFilter}
                    onChange={(e) =>
                      onUpdateSave(
                        updateDatingFilters(save, {
                          goalFilter: e.target.value as DatingGoalId | 'all',
                        })
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs"
                  >
                    <option value="all">Wszystkie cele</option>
                    {DATING_GOAL_SPECS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-500">Wiek od</span>
                  <input
                    type="number"
                    min={DATING_MIN_AGE}
                    max={DATING_MAX_AGE}
                    value={dp.filters.minAge}
                    onChange={(e) =>
                      onUpdateSave(updateDatingFilters(save, { minAge: Number(e.target.value) || 18 }))
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-500">Wiek do</span>
                  <input
                    type="number"
                    min={DATING_MIN_AGE}
                    max={DATING_MAX_AGE}
                    value={dp.filters.maxAge}
                    onChange={(e) =>
                      onUpdateSave(updateDatingFilters(save, { maxAge: Number(e.target.value) || 40 }))
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 font-mono text-xs"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] text-slate-500">Miasto lub słowo kluczowe</span>
                <input
                  type="text"
                  value={dp.filters.cityQuery}
                  onChange={(e) =>
                    onUpdateSave(updateDatingFilters(save, { cityQuery: e.target.value }))
                  }
                  placeholder="np. Warszawa, fitness, architekt..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-[11px] text-slate-500">Wymagane cechy charakteru</span>
                <div className="flex flex-wrap gap-1.5">
                  {DATING_TRAIT_SPECS.map((t) => {
                    const active = dp.filters.requiredTraits.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onUpdateSave(toggleDatingTraitFilter(save, t.id))}
                        className={`rounded-lg border px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                          active
                            ? 'border-rose-500 bg-rose-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Powiadomienia i prywatność
              </h3>
              {(
                [
                  { key: 'notifyLikes', label: 'Powiadomienia o nowych polubieniach' },
                  { key: 'notifyMessages', label: 'Powiadomienia o wiadomościach' },
                  { key: 'notifyJealousy', label: 'Alerty o zazdrości i kryzysach w relacji' },
                  { key: 'autoNpcInitiatives', label: 'Pozwól NPC pisać pierwszym i wysyłać lajki' },
                  { key: 'allowMaterialReact', label: 'Reakcje NPC na auta, pieniądze i mieszkanie' },
                ] as const
              ).map((s) => (
                <label key={s.key} className="flex items-center justify-between gap-2 py-1 cursor-pointer">
                  <span className="text-[11px] text-slate-700 dark:text-slate-200">{s.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(dp.settings[s.key])}
                    onChange={(e) =>
                      onUpdateSave(updateDatingPortalSettings(save, { [s.key]: e.target.checked }))
                    }
                    className="rounded border-slate-300"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* COMPACT PRIMARY BOTTOM TAB BAR (5 tabs + 3 utility tabs in top header = 8 total tabs) */}
      <nav className="h-14 px-1 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center shrink-0">
        {(
          [
            { id: 'discover', label: 'Odkrywaj', icon: Compass, badge: 0 },
            { id: 'likes', label: 'Polubienia', icon: Heart, badge: incomingLikeProfiles.length },
            { id: 'matches', label: 'Pary', icon: Sparkles, badge: 0 },
            { id: 'messages', label: 'Czaty', icon: MessageCircle, badge: unreadMessagesCount },
            { id: 'profile', label: 'Profil', icon: User, badge: 0 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap leading-none">{tab.label}</span>
              {tab.badge > 0 && (
                <span className="absolute top-1 right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-600 text-[9px] font-bold text-white flex items-center justify-center font-mono">
                  {tab.badge > 9 ? '9+' : tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {detailProfile && (
        <DatingNpcDetailModal
          save={save}
          profile={detailProfile}
          match={detailMatch}
          onUpdateSave={onUpdateSave}
          onOpenChat={handleOpenChat}
          onOpenHomeVisit={() => {
            setDetailProfileId(null);
            setShowHomeVisitModal(true);
          }}
          onClose={() => setDetailProfileId(null)}
        />
      )}

      {showHomeVisitModal && dp.activeHomeVisit?.active && (
        <DatingHomeVisitModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setShowHomeVisitModal(false)}
        />
      )}

      {photoManagerProfile && (
        <DatingNpcPhotoManagerModal
          save={save}
          profile={photoManagerProfile}
          onUpdateSave={onUpdateSave}
          onClose={() => setPhotoManagerProfileId(null)}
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
