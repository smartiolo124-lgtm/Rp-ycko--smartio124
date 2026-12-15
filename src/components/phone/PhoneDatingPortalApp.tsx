import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Eye,
  Heart,
  LayoutGrid,
  List,
  MessageCircle,
  Palette,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DATING_APPROACH_OPTIONS,
  DATING_BIO_TEMPLATES,
  DATING_CITY_QUICK_PICKS,
  DATING_DRINKING_OPTIONS,
  DATING_INTEREST_OPTIONS,
  DATING_LOOKING_FOR_OPTIONS,
  DATING_MAX_AGE,
  DATING_MIN_AGE,
  DATING_PLAYER_BG_THEMES,
  DATING_PLAYER_HAIR_COLORS,
  DATING_PLAYER_MAX_AGE,
  DATING_PLAYER_MIN_AGE,
  DATING_PLAYER_OUTFIT_COLORS,
  DATING_PLAYER_SKIN_TONES,
  DATING_PROMPT_QUESTIONS,
  DATING_SMOKING_OPTIONS,
  DATING_TRAIT_SPECS,
  DatingAvatarPalette,
  DatingMatchRecord,
  DatingPlayerAvatarStyle,
  DatingPlayerBeardStyle,
  DatingPlayerGlassesStyle,
  DatingPlayerHairStyle,
  DatingPlayerOutfitStyle,
  DatingProfile,
  dismissDatingMatchBanner,
  ensureDatingPortalState,
  filterDatingProfiles,
  getApproachLabel,
  getDatingCatalog,
  getDatingProfileById,
  getDatingProfileCompleteness,
  getDrinkingLabel,
  getLookingForLabel,
  getSharedGirlProfileHints,
  getSmokingLabel,
  getTraitLabel,
  getUnreadDatingMatchesCount,
  likeDatingProfile,
  markDatingMatchRead,
  passDatingProfile,
  resetDatingFilters,
  resetPassedAndRefreshProfiles,
  resetPlayerDatingProfile,
  sendDatingChatChoice,
  toggleDatingTraitFilter,
  togglePlayerDatingInterest,
  updateDatingFilters,
  updatePlayerDatingAvatar,
  updatePlayerDatingProfile,
} from '../../game/datingPortal';
import type { SaveGame } from '../../game/types';

interface PhoneDatingPortalAppProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  embeddedInBrowser?: boolean;
}

type DatingTab = 'discover' | 'filters' | 'matches' | 'profile';
type ProfileSubTab = 'preview' | 'appearance' | 'bio' | 'lifestyle';

const AGE_PRESETS: ReadonlyArray<{ label: string; minAge: number; maxAge: number }> = [
  { label: '18–23', minAge: 18, maxAge: 23 },
  { label: '24–30', minAge: 24, maxAge: 30 },
  { label: '31–40', minAge: 31, maxAge: 40 },
  { label: '18–45', minAge: 18, maxAge: 45 },
];

const DatingGirlPortrait: React.FC<{
  name: string;
  palette: DatingAvatarPalette;
  compact?: boolean;
}> = ({ name, palette, compact = false }) => {
  return (
    <div
      className={`relative overflow-hidden flex items-end justify-center select-none ${
        compact ? 'h-14 w-14 rounded-xl shrink-0' : 'h-40 w-full rounded-xl'
      }`}
      style={{
        background: `linear-gradient(155deg, ${palette.bgFrom}, ${palette.bgTo})`,
      }}
      role="img"
      aria-label={`Portret ${name}`}
    >
      <svg
        viewBox="0 0 120 120"
        className={compact ? 'h-14 w-14' : 'h-38 w-38'}
        aria-hidden="true"
      >
        {/* Back hair */}
        {palette.hairStyle === 'long' && (
          <path
            d="M32 48 C30 74 28 96 34 114 L86 114 C92 96 90 74 88 48 C86 24 72 16 60 16 C48 16 34 24 32 48 Z"
            fill={palette.hair}
          />
        )}
        {palette.hairStyle === 'wavy' && (
          <path
            d="M30 48 C25 65 31 82 28 104 L92 104 C89 82 95 65 90 48 C87 24 73 16 60 16 C47 16 33 24 30 48 Z"
            fill={palette.hair}
          />
        )}
        {palette.hairStyle === 'bob' && (
          <path
            d="M33 48 C31 64 33 78 38 84 L82 84 C87 78 89 64 87 48 C85 24 73 16 60 16 C47 16 35 24 33 48 Z"
            fill={palette.hair}
          />
        )}
        {palette.hairStyle === 'ponytail' && (
          <>
            <path
              d="M78 30 C95 34 102 58 94 84 C88 72 86 54 76 42 Z"
              fill={palette.hair}
            />
            <circle cx="60" cy="44" r="26" fill={palette.hair} />
          </>
        )}

        {/* Shoulders / outfit */}
        <path
          d="M20 120 C22 94 38 84 60 84 C82 84 98 94 100 120 Z"
          fill={palette.outfit}
        />
        <path d="M50 84 L60 95 L70 84 Z" fill={palette.accent} opacity="0.9" />

        {/* Neck */}
        <rect x="52" y="68" width="16" height="20" rx="7" fill={palette.skin} />

        {/* Face */}
        <ellipse cx="60" cy="51" rx="20" ry="23" fill={palette.skin} />

        {/* Front hair bangs / framing */}
        <path
          d="M39 46 C40 28 52 20 62 20 C74 20 81 30 81 46 C75 36 67 32 58 34 C49 36 43 40 39 46 Z"
          fill={palette.hair}
        />

        {/* Eyes & smile */}
        <circle cx="52" cy="51" r="2.2" fill="#1e293b" />
        <circle cx="68" cy="51" r="2.2" fill="#1e293b" />
        <path
          d="M52 60 Q60 66 68 60"
          fill="none"
          stroke="#9f1239"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="46" cy="56" r="3" fill="#fb7185" opacity="0.28" />
        <circle cx="74" cy="56" r="3" fill="#fb7185" opacity="0.28" />
      </svg>
    </div>
  );
};

const PLAYER_HAIR_STYLES: ReadonlyArray<{ id: DatingPlayerHairStyle; label: string }> = [
  { id: 'quiff', label: 'Zaczes' },
  { id: 'short', label: 'Krótkie' },
  { id: 'buzz', label: 'Na krótko' },
  { id: 'wavy', label: 'Fale' },
  { id: 'long', label: 'Dłuższe' },
];

const PLAYER_OUTFIT_STYLES: ReadonlyArray<{ id: DatingPlayerOutfitStyle; label: string }> = [
  { id: 'jacket', label: 'Kurtka' },
  { id: 'hoodie', label: 'Bluza' },
  { id: 'shirt', label: 'Koszula' },
  { id: 'tshirt', label: 'T-shirt' },
];

const PLAYER_GLASSES_STYLES: ReadonlyArray<{ id: DatingPlayerGlassesStyle; label: string }> = [
  { id: 'none', label: 'Brak' },
  { id: 'classic', label: 'Korekcyjne' },
  { id: 'sunglasses', label: 'Przeciwsłon.' },
];

const PLAYER_BEARD_STYLES: ReadonlyArray<{ id: DatingPlayerBeardStyle; label: string }> = [
  { id: 'none', label: 'Gładko' },
  { id: 'stubble', label: 'Zarost' },
  { id: 'full', label: 'Broda' },
];

const DatingPlayerAvatar: React.FC<{
  name: string;
  avatar: DatingPlayerAvatarStyle;
  size?: 'mini' | 'compact' | 'card';
}> = ({ name, avatar, size = 'card' }) => {
  const containerClass =
    size === 'mini'
      ? 'h-8 w-8 rounded-xl shrink-0'
      : size === 'compact'
        ? 'h-14 w-14 rounded-xl shrink-0'
        : 'h-36 w-full rounded-xl';
  const svgClass =
    size === 'mini' ? 'h-8 w-8' : size === 'compact' ? 'h-14 w-14' : 'h-36 w-36';

  return (
    <div
      className={`relative overflow-hidden flex items-end justify-center select-none ${containerClass}`}
      style={{
        background: `linear-gradient(155deg, ${avatar.bgFrom}, ${avatar.bgTo})`,
      }}
      role="img"
      aria-label={`Awatar profilu ${name}`}
    >
      <svg viewBox="0 0 120 120" className={svgClass} aria-hidden="true">
        {/* Back hair for long/wavy */}
        {avatar.hairStyle === 'long' && (
          <path
            d="M34 46 C32 68 32 88 38 102 L82 102 C88 88 88 68 86 46 C84 24 72 17 60 17 C48 17 36 24 34 46 Z"
            fill={avatar.hair}
          />
        )}
        {avatar.hairStyle === 'wavy' && (
          <path
            d="M32 45 C28 58 34 70 33 84 L87 84 C86 70 92 58 88 45 C85 24 72 17 60 17 C48 17 35 24 32 45 Z"
            fill={avatar.hair}
          />
        )}

        {/* Outfit base */}
        <path
          d="M18 120 C21 92 38 83 60 83 C82 83 99 92 102 120 Z"
          fill={avatar.outfit}
        />

        {/* Outfit details */}
        {avatar.outfitStyle === 'shirt' && (
          <>
            <path d="M47 83 L60 99 L73 83 Z" fill="#f8fafc" />
            <path d="M48 83 L55 92 L60 86 L65 92 L72 83" fill="none" stroke={avatar.accent} strokeWidth="2" />
          </>
        )}
        {avatar.outfitStyle === 'hoodie' && (
          <>
            <path
              d="M37 87 C44 98 76 98 83 87"
              fill="none"
              stroke={avatar.accent}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <line x1="53" y1="95" x2="53" y2="112" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
            <line x1="67" y1="95" x2="67" y2="112" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {avatar.outfitStyle === 'jacket' && (
          <>
            <path d="M51 83 L60 105 L69 83 Z" fill="#f1f5f9" />
            <path d="M47 84 L55 108" stroke={avatar.accent} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M73 84 L65 108" stroke={avatar.accent} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {avatar.outfitStyle === 'tshirt' && (
          <path d="M48 84 Q60 93 72 84" fill="none" stroke={avatar.accent} strokeWidth="2.8" />
        )}

        {/* Neck */}
        <rect x="52" y="67" width="16" height="20" rx="7" fill={avatar.skin} />

        {/* Ears */}
        <circle cx="40" cy="52" r="4" fill={avatar.skin} />
        <circle cx="80" cy="52" r="4" fill={avatar.skin} />

        {/* Face */}
        <ellipse cx="60" cy="51" rx="20" ry="23" fill={avatar.skin} />

        {/* Beard / Stubble */}
        {avatar.beard === 'stubble' && (
          <path
            d="M42 54 C42 66 50 74 60 74 C70 74 78 66 78 54 C75 62 68 67 60 67 C52 67 45 62 42 54 Z"
            fill={avatar.hair}
            opacity="0.28"
          />
        )}
        {avatar.beard === 'full' && (
          <path
            d="M41 53 C41 68 49 77 60 77 C71 77 79 68 79 53 C76 60 69 65 60 65 C51 65 44 60 41 53 Z"
            fill={avatar.hair}
            opacity="0.9"
          />
        )}

        {/* Hair crown styles */}
        {avatar.hairStyle === 'buzz' && (
          <path
            d="M40 44 C41 29 49 23 60 23 C71 23 79 29 80 44 C75 34 68 31 60 31 C52 31 45 34 40 44 Z"
            fill={avatar.hair}
          />
        )}
        {avatar.hairStyle === 'short' && (
          <path
            d="M39 45 C39 27 49 20 60 20 C71 20 81 27 81 45 C75 35 67 31 59 32 C50 33 44 37 39 45 Z"
            fill={avatar.hair}
          />
        )}
        {avatar.hairStyle === 'quiff' && (
          <path
            d="M39 46 C38 29 46 16 62 16 C75 16 82 25 81 45 C75 35 66 30 56 32 C47 34 42 39 39 46 Z"
            fill={avatar.hair}
          />
        )}
        {avatar.hairStyle === 'wavy' && (
          <path
            d="M38 46 C39 26 49 18 61 18 C73 18 82 27 82 46 C74 35 66 31 58 33 C49 35 43 39 38 46 Z"
            fill={avatar.hair}
          />
        )}
        {avatar.hairStyle === 'long' && (
          <path
            d="M39 46 C40 27 50 19 60 19 C71 19 80 27 81 46 C73 35 65 32 57 34 C49 35 43 40 39 46 Z"
            fill={avatar.hair}
          />
        )}

        {/* Eyes */}
        <circle cx="52" cy="50" r="2.2" fill="#0f172a" />
        <circle cx="68" cy="50" r="2.2" fill="#0f172a" />

        {/* Glasses */}
        {avatar.glasses === 'classic' && (
          <g stroke="#1e293b" strokeWidth="1.8" fill="none">
            <rect x="45" y="45" width="12" height="9" rx="2.5" />
            <rect x="63" y="45" width="12" height="9" rx="2.5" />
            <line x1="57" y1="49" x2="63" y2="49" />
          </g>
        )}
        {avatar.glasses === 'sunglasses' && (
          <g>
            <rect x="44" y="45" width="13" height="9" rx="2.5" fill="#0f172a" />
            <rect x="63" y="45" width="13" height="9" rx="2.5" fill="#0f172a" />
            <line x1="57" y1="48.5" x2="63" y2="48.5" stroke="#0f172a" strokeWidth="2" />
          </g>
        )}

        {/* Smile */}
        <path
          d="M53 60 Q60 65 67 60"
          fill="none"
          stroke={avatar.beard === 'full' ? '#f8fafc' : '#7f1d1d'}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

export const PhoneDatingPortalApp: React.FC<PhoneDatingPortalAppProps> = ({
  save,
  onUpdateSave,
  embeddedInBrowser = false,
}) => {
  const dp = useMemo(() => ensureDatingPortalState(save), [save]);
  const [activeTab, setActiveTab] = useState<DatingTab>('discover');
  const [profileSubTab, setProfileSubTab] = useState<ProfileSubTab>('preview');
  const [discoverMode, setDiscoverMode] = useState<'cards' | 'list'>('cards');
  const [expandedBio, setExpandedBio] = useState(false);
  const [activeChatProfileId, setActiveChatProfileId] = useState<string | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const playerProfile = dp.playerProfile;
  const profileCompleteness = useMemo(
    () => getDatingProfileCompleteness(playerProfile),
    [playerProfile]
  );

  const catalog = useMemo(() => getDatingCatalog(dp.extraSeed), [dp.extraSeed]);
  const seenSet = useMemo(
    () => new Set([...dp.likedIds, ...dp.passedIds]),
    [dp.likedIds, dp.passedIds]
  );

  // All profiles matching current age & trait requirements (used for count & list view)
  const allMatchingProfiles = useMemo(
    () => filterDatingProfiles(catalog, dp.filters),
    [catalog, dp.filters]
  );

  // Unseen profiles matching current age & trait requirements (used for card queue)
  const queueProfiles = useMemo(
    () => filterDatingProfiles(catalog, dp.filters, { excludeIds: seenSet }),
    [catalog, dp.filters, seenSet]
  );

  const currentCardProfile = queueProfiles[0] ?? null;
  const unreadMatchesCount = useMemo(() => getUnreadDatingMatchesCount(save), [save]);

  const bannerProfile = useMemo(
    () =>
      dp.lastMatchBannerProfileId
        ? getDatingProfileById(dp.lastMatchBannerProfileId, dp.extraSeed)
        : null,
    [dp.lastMatchBannerProfileId, dp.extraSeed]
  );

  const activeMatchRecord: DatingMatchRecord | null = useMemo(() => {
    if (!activeChatProfileId) return null;
    return dp.matches.find((m) => m.profileId === activeChatProfileId) ?? null;
  }, [dp.matches, activeChatProfileId]);

  const activeChatProfile: DatingProfile | null = useMemo(() => {
    if (!activeChatProfileId) return null;
    return getDatingProfileById(activeChatProfileId, dp.extraSeed);
  }, [activeChatProfileId, dp.extraSeed]);

  const activeFiltersCount = useMemo(() => {
    let count = dp.filters.requiredTraits.length;
    if (dp.filters.minAge !== DATING_MIN_AGE || dp.filters.maxAge !== DATING_MAX_AGE) {
      count += 1;
    }
    if (dp.filters.cityQuery.trim()) count += 1;
    return count;
  }, [dp.filters]);

  const handleLike = (profileId: string) => {
    setExpandedBio(false);
    const res = likeDatingProfile(save, profileId);
    onUpdateSave(res.nextState);
    if (!res.matched) {
      setFeedbackNotice(
        `Wysłano polubienie do ${res.profileName}. Tym razem brak dopasowania zwrotnego.`
      );
    } else {
      setFeedbackNotice(null);
    }
  };

  const handlePass = (profileId: string) => {
    setExpandedBio(false);
    setFeedbackNotice(null);
    onUpdateSave(passDatingProfile(save, profileId));
  };

  const handleOpenChat = (profileId: string) => {
    let next = dismissDatingMatchBanner(save);
    next = markDatingMatchRead(next, profileId);
    if (next !== save) onUpdateSave(next);
    setActiveChatProfileId(profileId);
    setActiveTab('matches');
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  const handleSendChatOption = (profileId: string, optionId: string) => {
    const next = sendDatingChatChoice(save, profileId, optionId);
    onUpdateSave(next);
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  const renderDiscoverView = () => (
    <div className="flex-1 overflow-y-auto p-3 space-y-3">
      {/* Match celebration banner */}
      {bannerProfile && (
        <div className="rounded-2xl border border-rose-300 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/40 p-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <DatingGirlPortrait
              name={bannerProfile.name}
              palette={bannerProfile.avatarPalette}
              compact
            />
            <div className="min-w-0">
              <p className="font-display text-xs font-bold text-rose-700 dark:text-rose-300 truncate">
                Jest para! {bannerProfile.name}, {bannerProfile.age}
              </p>
              <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                Możesz od razu zacząć krótki czat.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenChat(bannerProfile.id)}
              className="min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              Napisz
            </button>
            <button
              type="button"
              onClick={() => onUpdateSave(dismissDatingMatchBanner(save))}
              className="min-h-[36px] min-w-[36px] rounded-xl border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer"
              aria-label="Zamknij komunikat o parze"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {feedbackNotice && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
          <span>{feedbackNotice}</span>
          <button
            type="button"
            onClick={() => setFeedbackNotice(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer shrink-0"
            aria-label="Zamknij powiadomienie"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active filter summary strip */}
      <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-slate-600 dark:text-slate-400">
        <span className="truncate">
          Wiek <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-200">{dp.filters.minAge}–{dp.filters.maxAge}</span>
          {dp.filters.requiredTraits.length > 0 && (
            <>
              {' · '}
              <span className="text-slate-800 dark:text-slate-200 font-medium">
                {dp.filters.requiredTraits.map(getTraitLabel).join(' · ')}
              </span>
            </>
          )}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setDiscoverMode((m) => (m === 'cards' ? 'list' : 'cards'))}
            className="min-h-[32px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            {discoverMode === 'cards' ? (
              <>
                <List className="w-3 h-3" />
                Lista
              </>
            ) : (
              <>
                <LayoutGrid className="w-3 h-3" />
                Karty
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mode 1: Single Card Discovery */}
      {discoverMode === 'cards' && (
        <>
          {currentCardProfile ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-3 shadow-xs">
              <DatingGirlPortrait
                name={currentCardProfile.name}
                palette={currentCardProfile.avatarPalette}
              />

              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-tight">
                    {currentCardProfile.name},{' '}
                    <span className="font-mono tabular-nums">{currentCardProfile.age}</span>
                  </h3>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {currentCardProfile.city}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {currentCardProfile.job}
                </p>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentCardProfile.bio}
              </p>

              {/* Clean unboxed profile traits & lifestyle facts */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Uczciwość</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {currentCardProfile.honestyLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Nałogi</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {currentCardProfile.addictionLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Finanse</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {currentCardProfile.wealthLabel}
                  </span>
                </div>
                {expandedBio && (
                  <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                    <span className="text-slate-500 dark:text-slate-400">Cechy: </span>
                    {currentCardProfile.traits.map(getTraitLabel).join(' · ')}
                  </div>
                )}
              </div>

              {!expandedBio && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {currentCardProfile.traits.map(getTraitLabel).join(' · ')}
                </div>
              )}

              {(() => {
                const shared = getSharedGirlProfileHints(playerProfile, currentCardProfile);
                if (shared.length === 0) return null;
                return (
                  <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    Zbieżność z Twoim profilem: {shared.join(' · ')}
                  </div>
                );
              })()}

              {/* Thumb-zone actions */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handlePass(currentCardProfile.id)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                  Pomiń
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedBio((v) => !v)}
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  {expandedBio ? 'Mniej' : 'Więcej'}
                </button>
                <button
                  type="button"
                  onClick={() => handleLike(currentCardProfile.id)}
                  className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                >
                  <Heart className="w-4 h-4 fill-current" />
                  Polub
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-3">
              <div className="mx-auto h-11 w-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                <Search className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {allMatchingProfiles.length === 0
                    ? 'Brak dziewczyn dla tych wymagań'
                    : 'Przejrzano wszystkie pasujące profile'}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {allMatchingProfiles.length === 0
                    ? 'Poszerz widełki wieku lub odznacz część wymagań, aby zobaczyć więcej kandydatek.'
                    : 'Możesz odświeżyć pulę profili, przełączyć widok na listę lub zmienić filtry.'}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {allMatchingProfiles.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => onUpdateSave(resetPassedAndRefreshProfiles(save))}
                    className="min-h-[44px] w-full rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Odśwież pulę profili
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('filters')}
                    className="min-h-[44px] w-full rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Zmień wiek i wymagania
                  </button>
                )}
                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateSave(resetDatingFilters(save))}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Wyczyść filtry
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Mode 2: All Filtered Profiles List */}
      {discoverMode === 'list' && (
        <div className="space-y-2">
          {allMatchingProfiles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-center space-y-2.5">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Brak profili spełniających obecne filtry.
              </p>
              <button
                type="button"
                onClick={() => onUpdateSave(resetDatingFilters(save))}
                className="min-h-[44px] w-full rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Pokaż wszystkie profile
              </button>
            </div>
          ) : (
            allMatchingProfiles.map((profile) => {
              const isMatched = dp.matches.some((m) => m.profileId === profile.id);
              const isLiked = dp.likedIds.includes(profile.id);
              return (
                <div
                  key={profile.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <DatingGirlPortrait
                      name={profile.name}
                      palette={profile.avatarPalette}
                      compact
                    />
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                          {profile.name},{' '}
                          <span className="font-mono tabular-nums">{profile.age}</span>
                        </h4>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                          {profile.city}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate">
                        {profile.job}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {profile.honestyLabel} · {profile.addictionLabel}
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                    {profile.wealthLabel} · {profile.traits.map(getTraitLabel).join(' · ')}
                  </p>
                  <div className="flex items-center justify-end gap-2 pt-0.5">
                    {isMatched ? (
                      <button
                        type="button"
                        onClick={() => handleOpenChat(profile.id)}
                        className="min-h-[40px] rounded-xl bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-white dark:text-slate-950 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Otwórz czat
                      </button>
                    ) : isLiked ? (
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Polubiono wcześniej
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleLike(profile.id)}
                        className="min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-1.5 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Heart className="w-3.5 h-3.5 fill-current" />
                        Polub
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );

  const renderFiltersView = () => (
    <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
      {/* Age range section */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
              Wiek dziewczyny
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Wybierz przedział wiekowy od 18 do 45 lat
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs font-bold text-rose-600 dark:text-rose-400">
            {dp.filters.minAge}–{dp.filters.maxAge} lat
          </span>
        </div>

        {/* Quick age presets */}
        <div className="grid grid-cols-4 gap-1.5">
          {AGE_PRESETS.map((preset) => {
            const active =
              dp.filters.minAge === preset.minAge && dp.filters.maxAge === preset.maxAge;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onUpdateSave(
                    updateDatingFilters(save, {
                      minAge: preset.minAge,
                      maxAge: preset.maxAge,
                    })
                  )
                }
                className={`min-h-[40px] rounded-xl border text-[11px] font-mono tabular-nums font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Exact min / max age controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label
              htmlFor="dating-min-age"
              className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300"
            >
              Wiek od
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateSave(updateDatingFilters(save, { minAge: dp.filters.minAge - 1 }))
                }
                disabled={dp.filters.minAge <= DATING_MIN_AGE}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                -
              </button>
              <input
                id="dating-min-age"
                type="number"
                min={DATING_MIN_AGE}
                max={DATING_MAX_AGE}
                value={dp.filters.minAge}
                onChange={(e) =>
                  onUpdateSave(
                    updateDatingFilters(save, {
                      minAge: Number(e.target.value) || DATING_MIN_AGE,
                    })
                  )
                }
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateSave(updateDatingFilters(save, { minAge: dp.filters.minAge + 1 }))
                }
                disabled={dp.filters.minAge >= DATING_MAX_AGE}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="dating-max-age"
              className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300"
            >
              Wiek do
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateSave(updateDatingFilters(save, { maxAge: dp.filters.maxAge - 1 }))
                }
                disabled={dp.filters.maxAge <= DATING_MIN_AGE}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                -
              </button>
              <input
                id="dating-max-age"
                type="number"
                min={DATING_MIN_AGE}
                max={DATING_MAX_AGE}
                value={dp.filters.maxAge}
                onChange={(e) =>
                  onUpdateSave(
                    updateDatingFilters(save, {
                      maxAge: Number(e.target.value) || DATING_MAX_AGE,
                    })
                  )
                }
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateSave(updateDatingFilters(save, { maxAge: dp.filters.maxAge + 1 }))
                }
                disabled={dp.filters.maxAge >= DATING_MAX_AGE}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* City or keyword filter */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
        <label
          htmlFor="dating-city-search"
          className="block font-display text-xs font-bold text-slate-900 dark:text-white"
        >
          Miasto lub słowo kluczowe
        </label>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="dating-city-search"
            type="text"
            value={dp.filters.cityQuery}
            onChange={(e) =>
              onUpdateSave(updateDatingFilters(save, { cityQuery: e.target.value }))
            }
            placeholder="Np. Warszawa, Nowe Miasto, studentka, firma..."
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-rose-500 focus:outline-none"
          />
          {dp.filters.cityQuery && (
            <button
              type="button"
              onClick={() => onUpdateSave(updateDatingFilters(save, { cityQuery: '' }))}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              aria-label="Wyczyść miasto"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Requirements toggles */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
              Wymagania wobec dziewczyny
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Zaznacz cechy, które musi posiadać szukana osoba
            </p>
          </div>
          {dp.filters.requiredTraits.length > 0 && (
            <button
              type="button"
              onClick={() => onUpdateSave(updateDatingFilters(save, { requiredTraits: [] }))}
              className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer shrink-0"
            >
              Odznacz ({dp.filters.requiredTraits.length})
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          {DATING_TRAIT_SPECS.map((trait) => {
            const active = dp.filters.requiredTraits.includes(trait.id);
            return (
              <button
                key={trait.id}
                type="button"
                onClick={() => onUpdateSave(toggleDatingTraitFilter(save, trait.id))}
                className={`w-full min-h-[44px] rounded-xl border px-3 py-2 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/35 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{trait.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {trait.shortDesc}
                  </div>
                </div>
                <span
                  className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    active
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Apply / Reset footer actions */}
      <div className="grid grid-cols-2 gap-2 pb-1">
        <button
          type="button"
          onClick={() => onUpdateSave(resetDatingFilters(save))}
          className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Resetuj
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          Pokaż (<span className="font-mono tabular-nums">{allMatchingProfiles.length}</span>)
        </button>
      </div>
    </div>
  );

  const renderMatchesAndChatView = () => {
    if (activeMatchRecord && activeChatProfile) {
      const nextStepOptions = activeChatProfile.chatSteps[activeMatchRecord.chatStep] ?? [];
      return (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Chat Header */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveChatProfileId(null)}
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Wróć do listy par"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <DatingGirlPortrait
              name={activeChatProfile.name}
              palette={activeChatProfile.avatarPalette}
              compact
            />
            <div className="min-w-0 flex-1">
              <div className="font-display text-xs font-bold text-slate-900 dark:text-white truncate">
                {activeChatProfile.name},{' '}
                <span className="font-mono tabular-nums">{activeChatProfile.age}</span>
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {activeChatProfile.city} · {activeChatProfile.traits.slice(0, 3).map(getTraitLabel).join(' · ')}
              </div>
            </div>
          </div>

          {/* Chat Transcript */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {activeMatchRecord.messages.map((msg) => {
              const isPlayer = msg.sender === 'player';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isPlayer ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                      isPlayer
                        ? 'bg-rose-600 text-white rounded-br-sm'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="mt-0.5 px-1 text-[9px] font-mono tabular-nums text-slate-400">
                    {msg.timeLabel}
                  </span>
                </div>
              );
            })}

            {activeMatchRecord.outcomeLabel && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-center space-y-1">
                <p className="text-[11px] font-semibold text-slate-900 dark:text-white">
                  {activeMatchRecord.outcomeLabel}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Krótka rozmowa zakończona — możesz wrócić do przeglądania kolejnych profili.
                </p>
              </div>
            )}

            <div ref={chatBottomRef} />
          </div>

          {/* Short Chat Reply Choices */}
          <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5 shrink-0">
            {nextStepOptions.length > 0 ? (
              <>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 px-0.5">
                  Wybierz odpowiedź:
                </p>
                <div className="space-y-1.5">
                  {nextStepOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSendChatOption(activeChatProfile.id, opt.id)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/35 px-3 py-2 text-left text-[11px] font-medium text-slate-900 dark:text-slate-100 transition-colors cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveChatProfileId(null);
                  setActiveTab('discover');
                }}
                className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-xs font-semibold text-white dark:text-slate-950 cursor-pointer"
              >
                Wróć do wyszukiwania profili
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {dp.matches.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center space-y-3">
            <div className="mx-auto h-11 w-11 rounded-2xl bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <Heart className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Brak dopasowanych par
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Przejrzyj profile w zakładce Odkrywaj i kliknij Polub, aby rozpocząć krótki czat.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('discover')}
              className="min-h-[44px] w-full rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Szukaj dziewczyn
            </button>
          </div>
        ) : (
          dp.matches.map((match) => {
            const prof = getDatingProfileById(match.profileId, dp.extraSeed);
            if (!prof) return null;
            const lastMsg = match.messages[match.messages.length - 1];
            return (
              <button
                key={match.profileId}
                type="button"
                onClick={() => handleOpenChat(match.profileId)}
                className="w-full min-h-[64px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-rose-400 p-3 text-left flex items-center gap-3 cursor-pointer transition-colors"
              >
                <DatingGirlPortrait
                  name={prof.name}
                  palette={prof.avatarPalette}
                  compact
                />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-slate-900 dark:text-white truncate">
                      {prof.name}, <span className="font-mono tabular-nums">{prof.age}</span>
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 shrink-0">
                      {match.unread ? 'Nowa para' : match.outcomeLabel ? 'Zakończono' : 'Czat'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                    {lastMsg?.text ?? prof.openerMessage}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {prof.city} · {prof.traits.slice(0, 3).map(getTraitLabel).join(' · ')}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    );
  };

  const renderProfileView = () => {
    const cleanCity = playerProfile.city.trim();
    const cleanHeadline = playerProfile.headline.trim();
    const cleanName = playerProfile.displayName.trim() || 'Twój profil';

    return (
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Profile Header Summary + Completeness */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <DatingPlayerAvatar
              name={cleanName}
              avatar={playerProfile.avatar}
              size="compact"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                  {cleanName},{' '}
                  <span className="font-mono tabular-nums">{playerProfile.age}</span>
                </h3>
                <span className="font-mono tabular-nums text-[11px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                  {profileCompleteness.percent}%
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                {getLookingForLabel(playerProfile.lookingFor)}
                {playerProfile.showCity && cleanCity ? ` · ${cleanCity}` : ''}
              </p>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-1">
                <div
                  className="h-full bg-rose-600 transition-all duration-200"
                  style={{ width: `${profileCompleteness.percent}%` }}
                />
              </div>
            </div>
          </div>

          {profileCompleteness.missingHints.length > 0 && (
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Do pełnego profilu: {profileCompleteness.missingHints.join(' · ')}
            </p>
          )}
        </div>

        {/* Sub-navigation inside Profile Customization */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {(
            [
              { id: 'preview', label: 'Podgląd' },
              { id: 'appearance', label: 'Wygląd' },
              { id: 'bio', label: 'Dane' },
              { id: 'lifestyle', label: 'Styl' },
            ] as const
          ).map((sub) => {
            const active = profileSubTab === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setProfileSubTab(sub.id)}
                className={`min-h-[38px] rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sub.label}
              </button>
            );
          })}
        </div>

        {/* Sub-tab 1: Live Card Preview */}
        {profileSubTab === 'preview' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                Tak wygląda Twoja wizytówka na Blisko.pl
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-3 shadow-xs">
              <DatingPlayerAvatar
                name={cleanName}
                avatar={playerProfile.avatar}
                size="card"
              />

              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-tight">
                    {cleanName},{' '}
                    <span className="font-mono tabular-nums">{playerProfile.age}</span>
                  </h4>
                  {playerProfile.showCity && cleanCity && (
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {cleanCity}
                    </span>
                  )}
                </div>
                {playerProfile.showHeadline && cleanHeadline && (
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {cleanHeadline}
                  </p>
                )}
              </div>

              {playerProfile.bio.trim() ? (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {playerProfile.bio}
                </p>
              ) : (
                <p className="text-xs italic text-slate-400">
                  Dodaj krótki opis o sobie w zakładce Dane.
                </p>
              )}

              {playerProfile.promptAnswer.trim() && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-0.5">
                  <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {playerProfile.promptQuestion}
                  </p>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    „{playerProfile.promptAnswer}”
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Szukam</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {getLookingForLabel(playerProfile.lookingFor)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Podejście</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {getApproachLabel(playerProfile.honestyApproach)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Papierosy / używki</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {getSmokingLabel(playerProfile.smokingHabit)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Alkohol</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 text-right">
                    {getDrinkingLabel(playerProfile.drinkingHabit)}
                  </span>
                </div>
              </div>

              {playerProfile.interests.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="text-slate-500 dark:text-slate-400">Zainteresowania: </span>
                  {playerProfile.interests.join(' · ')}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProfileSubTab('appearance')}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                Zmień wygląd
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('discover')}
                className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                Wróć do profili
              </button>
            </div>
          </div>
        )}

        {/* Sub-tab 2: Avatar & Card Theme Editor */}
        {profileSubTab === 'appearance' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <DatingPlayerAvatar
                name={cleanName}
                avatar={playerProfile.avatar}
                size="card"
              />
              <p className="text-[10px] text-center text-slate-500 dark:text-slate-400">
                Podgląd zdjęcia profilowego aktualizuje się na żywo
              </p>
            </div>

            {/* Card background */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Tło zdjęcia profilowego
              </h4>
              <div className="grid grid-cols-3 gap-1.5">
                {DATING_PLAYER_BG_THEMES.map((theme) => {
                  const active =
                    playerProfile.avatar.bgFrom === theme.bgFrom &&
                    playerProfile.avatar.bgTo === theme.bgTo;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        onUpdateSave(
                          updatePlayerDatingAvatar(save, {
                            bgFrom: theme.bgFrom,
                            bgTo: theme.bgTo,
                          })
                        )
                      }
                      className={`min-h-[42px] rounded-xl border px-2 py-1.5 flex items-center gap-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-md border border-black/10 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${theme.bgFrom}, ${theme.bgTo})`,
                        }}
                      />
                      <span className="truncate">{theme.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Hair style & color */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Fryzura i kolor włosów
              </h4>
              <div className="grid grid-cols-3 gap-1.5">
                {PLAYER_HAIR_STYLES.map((hs) => {
                  const active = playerProfile.avatar.hairStyle === hs.id;
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingAvatar(save, { hairStyle: hs.id }))
                      }
                      className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {hs.label}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {DATING_PLAYER_HAIR_COLORS.map((hc) => {
                  const active = playerProfile.avatar.hair === hc.color;
                  return (
                    <button
                      key={hc.color}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingAvatar(save, { hair: hc.color }))
                      }
                      className={`min-h-[38px] rounded-xl border px-2 flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer ${
                        active
                          ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: hc.color }}
                      />
                      <span className="truncate">{hc.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Skin, beard & glasses */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Twarz, zarost i okulary
              </h4>
              <div className="grid grid-cols-4 gap-1.5">
                {DATING_PLAYER_SKIN_TONES.map((sk) => {
                  const active = playerProfile.avatar.skin === sk.color;
                  return (
                    <button
                      key={sk.color}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingAvatar(save, { skin: sk.color }))
                      }
                      className={`min-h-[38px] rounded-xl border px-1.5 flex items-center justify-center gap-1 text-[10px] font-semibold cursor-pointer ${
                        active
                          ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: sk.color }}
                      />
                      <span className="truncate">{sk.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {PLAYER_BEARD_STYLES.map((bd) => {
                  const active = playerProfile.avatar.beard === bd.id;
                  return (
                    <button
                      key={bd.id}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingAvatar(save, { beard: bd.id }))
                      }
                      className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-semibold cursor-pointer ${
                        active
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {bd.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {PLAYER_GLASSES_STYLES.map((gl) => {
                  const active = playerProfile.avatar.glasses === gl.id;
                  return (
                    <button
                      key={gl.id}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingAvatar(save, { glasses: gl.id }))
                      }
                      className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-semibold cursor-pointer ${
                        active
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {gl.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Outfit style & color */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Ubiór na zdjęciu
              </h4>
              <div className="grid grid-cols-4 gap-1.5">
                {PLAYER_OUTFIT_STYLES.map((os) => {
                  const active = playerProfile.avatar.outfitStyle === os.id;
                  return (
                    <button
                      key={os.id}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingAvatar(save, { outfitStyle: os.id }))
                      }
                      className={`min-h-[40px] rounded-xl border px-1.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {os.label}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {DATING_PLAYER_OUTFIT_COLORS.map((oc) => {
                  const active = playerProfile.avatar.outfit === oc.outfit;
                  return (
                    <button
                      key={oc.outfit}
                      type="button"
                      onClick={() =>
                        onUpdateSave(
                          updatePlayerDatingAvatar(save, {
                            outfit: oc.outfit,
                            accent: oc.accent,
                          })
                        )
                      }
                      className={`min-h-[38px] rounded-xl border px-1 flex flex-col items-center justify-center gap-0.5 text-[9px] font-semibold cursor-pointer ${
                        active
                          ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: oc.outfit }}
                      />
                      <span className="truncate max-w-full">{oc.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* Sub-tab 3: Basic Info, Bio & Icebreaker Prompt */}
        {profileSubTab === 'bio' && (
          <div className="space-y-3">
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Podstawowe informacje
              </h4>

              <div className="space-y-1">
                <label
                  htmlFor="dating-player-name"
                  className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  Imię lub pseudonim
                </label>
                <input
                  id="dating-player-name"
                  type="text"
                  maxLength={28}
                  value={playerProfile.displayName}
                  onChange={(e) =>
                    onUpdateSave(updatePlayerDatingProfile(save, { displayName: e.target.value }))
                  }
                  placeholder="Np. Kuba"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="dating-player-age"
                  className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  Wiek na profilu (18–65)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSave(
                        updatePlayerDatingProfile(save, { age: playerProfile.age - 1 })
                      )
                    }
                    disabled={playerProfile.age <= DATING_PLAYER_MIN_AGE}
                    className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    id="dating-player-age"
                    type="number"
                    min={DATING_PLAYER_MIN_AGE}
                    max={DATING_PLAYER_MAX_AGE}
                    value={playerProfile.age}
                    onChange={(e) =>
                      onUpdateSave(
                        updatePlayerDatingProfile(save, {
                          age: Number(e.target.value) || DATING_PLAYER_MIN_AGE,
                        })
                      )
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSave(
                        updatePlayerDatingProfile(save, { age: playerProfile.age + 1 })
                      )
                    }
                    disabled={playerProfile.age >= DATING_PLAYER_MAX_AGE}
                    className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="dating-player-city"
                    className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Miasto
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSave(
                        updatePlayerDatingProfile(save, { showCity: !playerProfile.showCity })
                      )
                    }
                    className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                  >
                    {playerProfile.showCity ? 'Widoczne na karcie' : 'Ukryte na karcie'}
                  </button>
                </div>
                <input
                  id="dating-player-city"
                  type="text"
                  maxLength={36}
                  value={playerProfile.city}
                  onChange={(e) =>
                    onUpdateSave(updatePlayerDatingProfile(save, { city: e.target.value }))
                  }
                  placeholder="Np. Nowe Miasto Bursztynowe"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none"
                />
                <div className="flex flex-wrap gap-1">
                  {DATING_CITY_QUICK_PICKS.map((city) => {
                    const active = playerProfile.city === city;
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() =>
                          onUpdateSave(updatePlayerDatingProfile(save, { city }))
                        }
                        className={`min-h-[32px] rounded-lg border px-2 py-1 text-[10px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {city}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="dating-player-headline"
                    className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Zawód / nagłówek
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSave(
                        updatePlayerDatingProfile(save, {
                          showHeadline: !playerProfile.showHeadline,
                        })
                      )
                    }
                    className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                  >
                    {playerProfile.showHeadline ? 'Widoczny' : 'Ukryty'}
                  </button>
                </div>
                <input
                  id="dating-player-headline"
                  type="text"
                  maxLength={54}
                  value={playerProfile.headline}
                  onChange={(e) =>
                    onUpdateSave(updatePlayerDatingProfile(save, { headline: e.target.value }))
                  }
                  placeholder="Np. Własna firma · logistyka i motoryzacja"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none"
                />
              </div>
            </section>

            {/* Bio + templates */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="dating-player-bio"
                  className="font-display text-xs font-bold text-slate-900 dark:text-white"
                >
                  Opis „O mnie”
                </label>
                <span className="font-mono tabular-nums text-[10px] text-slate-400">
                  {playerProfile.bio.length}/220
                </span>
              </div>
              <textarea
                id="dating-player-bio"
                rows={3}
                maxLength={220}
                value={playerProfile.bio}
                onChange={(e) =>
                  onUpdateSave(updatePlayerDatingProfile(save, { bio: e.target.value }))
                }
                placeholder="Napisz kilka zdań o sobie..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white leading-relaxed focus:border-rose-500 focus:outline-none resize-none"
              />
              <div className="space-y-1">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                  Szybkie propozycje opisu:
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {DATING_BIO_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingProfile(save, { bio: tpl.text }))
                      }
                      className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-rose-500 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Icebreaker Prompt */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Pytanie zaczepne na profilu
              </h4>
              <div className="space-y-1">
                {DATING_PROMPT_QUESTIONS.map((q) => {
                  const active = playerProfile.promptQuestion === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingProfile(save, { promptQuestion: q }))
                      }
                      className={`w-full min-h-[38px] rounded-xl border px-3 py-1.5 text-left text-[11px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-slate-900 dark:text-white font-semibold'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {q}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                maxLength={120}
                value={playerProfile.promptAnswer}
                onChange={(e) =>
                  onUpdateSave(updatePlayerDatingProfile(save, { promptAnswer: e.target.value }))
                }
                placeholder="Twoja odpowiedź widoczna na wizytówce..."
                aria-label="Odpowiedź na pytanie zaczepne"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none"
              />
            </section>
          </div>
        )}

        {/* Sub-tab 4: Lifestyle, Intentions & Interests */}
        {profileSubTab === 'lifestyle' && (
          <div className="space-y-3">
            {/* Looking for */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Czego szukam na portalu
              </h4>
              <div className="grid grid-cols-2 gap-1.5">
                {DATING_LOOKING_FOR_OPTIONS.map((opt) => {
                  const active = playerProfile.lookingFor === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateSave(updatePlayerDatingProfile(save, { lookingFor: opt.id }))
                      }
                      className={`min-h-[52px] rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/35 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{opt.label}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                        {opt.shortDesc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Approach & habits */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
              <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Styl życia i podejście
              </h4>

              <div className="space-y-1">
                <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Podejście do znajomości
                </span>
                <div className="space-y-1">
                  {DATING_APPROACH_OPTIONS.map((opt) => {
                    const active = playerProfile.honestyApproach === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSave(
                            updatePlayerDatingProfile(save, { honestyApproach: opt.id })
                          )
                        }
                        className={`w-full min-h-[40px] rounded-xl border px-3 text-left text-[11px] font-semibold cursor-pointer ${
                          active
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Papierosy i używki
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {DATING_SMOKING_OPTIONS.map((opt) => {
                    const active = playerProfile.smokingHabit === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSave(
                            updatePlayerDatingProfile(save, { smokingHabit: opt.id })
                          )
                        }
                        className={`min-h-[40px] rounded-xl border px-1.5 text-[10px] font-semibold cursor-pointer ${
                          active
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Alkohol
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {DATING_DRINKING_OPTIONS.map((opt) => {
                    const active = playerProfile.drinkingHabit === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSave(
                            updatePlayerDatingProfile(save, { drinkingHabit: opt.id })
                          )
                        }
                        className={`min-h-[40px] rounded-xl border px-1.5 text-[10px] font-semibold cursor-pointer ${
                          active
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Interests selector (up to 5) */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                  Zainteresowania (maks. 5)
                </h4>
                <span className="font-mono tabular-nums text-[11px] font-bold text-rose-600 dark:text-rose-400">
                  {playerProfile.interests.length}/5
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {DATING_INTEREST_OPTIONS.map((interest) => {
                  const active = playerProfile.interests.includes(interest);
                  const disabled = !active && playerProfile.interests.length >= 5;
                  return (
                    <button
                      key={interest}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        onUpdateSave(togglePlayerDatingInterest(save, interest))
                      }
                      className={`min-h-[38px] rounded-xl border px-2 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                        active
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="grid grid-cols-2 gap-2 pb-1">
              <button
                type="button"
                onClick={() => onUpdateSave(resetPlayerDatingProfile(save))}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Domyślny profil
              </button>
              <button
                type="button"
                onClick={() => setProfileSubTab('preview')}
                className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Zobacz wizytówkę
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <div className="px-3.5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-8 w-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <Heart className="w-4 h-4 fill-current" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold tracking-tight truncate">
              Blisko.pl
            </h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {embeddedInBrowser ? 'Portal randkowy online' : 'Dopasowania i profil'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('filters')}
            className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            aria-label="Filtry wyszukiwania"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span className="font-mono tabular-nums">{allMatchingProfiles.length}</span>
            {activeFiltersCount > 0 && (
              <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400">
                ({activeFiltersCount})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`rounded-xl p-0.5 border transition-colors cursor-pointer shrink-0 ${
              activeTab === 'profile'
                ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/40'
                : 'border-slate-200 dark:border-slate-700 hover:border-rose-400'
            }`}
            aria-label="Personalizuj mój profil"
          >
            <DatingPlayerAvatar
              name={playerProfile.displayName}
              avatar={playerProfile.avatar}
              size="mini"
            />
          </button>
        </div>
      </div>

      {/* Main Content */}
      {activeTab === 'discover' && renderDiscoverView()}
      {activeTab === 'filters' && renderFiltersView()}
      {activeTab === 'matches' && renderMatchesAndChatView()}
      {activeTab === 'profile' && renderProfileView()}

      {/* Ergonomic Bottom Navigation Bar */}
      <div className="grid grid-cols-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveChatProfileId(null);
            setActiveTab('discover');
          }}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'discover'
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Odkrywaj</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('filters')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'filters'
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>
            Filtry{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('matches')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'matches'
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>
            Pary (<span className="font-mono tabular-nums">{dp.matches.length}</span>
            {unreadMatchesCount > 0 ? ` · ${unreadMatchesCount}` : ''})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Profil</span>
        </button>
      </div>
    </div>
  );
};
