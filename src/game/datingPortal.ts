import { getAdulthoodHousingState } from './adulthoodHousing';
import { formatGameTime, formatPLN, getExactAge } from './catalog';
import {
  GENERATED_DATING_IMAGES,
  getDatingCatalog,
  getDatingProfileById,
} from './datingCatalog';
import {
  DATING_GOAL_SPECS,
  DATING_MAX_AGE,
  DATING_MIN_AGE,
  DATING_NPC_INTENTION_SPECS,
  DATING_PERSONALITY_SPECS,
  DATING_PHOTO_CATEGORIES,
  DATING_PLAYER_FEELINGS,
  DATING_STATUS_SPECS,
  DATING_TRAIT_SPECS,
  type DatingChatMessage,
  type DatingCompanionMode,
  type DatingCompanionState,
  type DatingDateTypeId,
  type DatingPendingDateInvite,
  type DatingPersonalitySpec,
  type DatingPersonalityTypeId,
  type DatingWhoLikesMePrefs,
  type DatingGender,
  type DatingGoalId,
  type DatingHomeActionId,
  type DatingHomeRoomId,
  type DatingHomeVisitState,
  type DatingLookingFor,
  type DatingMatchRecord,
  type DatingMaterialWish,
  type DatingNotificationItem,
  type DatingNpcIntentionId,
  type DatingNpcPhoto,
  type DatingNpcScheduleSlot,
  type DatingPhotoCategoryId,
  type DatingPhotoVisibility,
  type DatingRomanticActionCategory,
  type DatingRomanticActionId,
  type DatingPlayerApproach,
  type DatingPlayerAvatarStyle,
  type DatingPlayerDrinkingHabit,
  type DatingPlayerFeelingId,
  type DatingPlayerPerspective,
  type DatingPlayerProfile,
  type DatingPlayerSmokingHabit,
  type DatingPortalFilters,
  type DatingPortalSettings,
  type DatingPortalState,
  type DatingProfile,
  type DatingProfilePhoto,
  type DatingRelationshipStage,
  type DatingRelationshipStats,
  type DatingSeekingGender,
  type DatingTraitId,
} from './datingTypes';
import {
  reclaimUnapprovedPartnerAssets,
  transferPartnerAssetsToPlayer,
} from './datingFamilyAssets';
import { getPropertyById } from './realEstate';
import type { SaveGame } from './types';

export * from './datingTypes';
export * from './datingFamilyAssets';
export { GENERATED_DATING_IMAGES, getDatingCatalog, getDatingProfileById };

export const DATING_LOOKING_FOR_OPTIONS: ReadonlyArray<{
  id: DatingLookingFor;
  label: string;
  shortDesc: string;
}> = [
  { id: 'serious', label: 'Stała relacja / Związek', shortDesc: 'Szukam konkretnej osoby na dłużej' },
  { id: 'coffee', label: 'Kawa, spacer i poznawanie się', shortDesc: 'Bez pośpiechu, najpierw dobra rozmowa' },
  { id: 'casual', label: 'Luźna relacja bez presji', shortDesc: 'Spontaniczne spotkania i dobry klimat' },
  { id: 'friends', label: 'Znajomości i przyjaźń', shortDesc: 'Nowe kontakty w mieście i wspólne pasje' },
] as const;

export const DATING_SMOKING_OPTIONS: ReadonlyArray<{ id: DatingPlayerSmokingHabit; label: string }> = [
  { id: 'zero', label: 'Nie palę' },
  { id: 'occasional', label: 'Okazjonalnie' },
  { id: 'party', label: 'Tylko na imprezach' },
] as const;

export const DATING_DRINKING_OPTIONS: ReadonlyArray<{ id: DatingPlayerDrinkingHabit; label: string }> = [
  { id: 'zero', label: 'Zero alkoholu' },
  { id: 'occasional', label: 'Okazjonalnie' },
  { id: 'social', label: 'Towarzysko w weekendy' },
] as const;

export const DATING_APPROACH_OPTIONS: ReadonlyArray<{ id: DatingPlayerApproach; label: string }> = [
  { id: 'direct', label: 'Szczerość i bez gierek' },
  { id: 'calm', label: 'Spokojnie i z dystansem' },
  { id: 'spontaneous', label: 'Spontanicznie i z humorem' },
] as const;

export const DATING_INTEREST_CHIPS: readonly string[] = [
  'Motoryzacja',
  'Siłownia',
  'Sport',
  'Kawa',
  'Kino',
  'Gotowanie',
  'Góry',
  'Morze',
  'Podróże',
  'Muzyka',
  'Imprezy',
  'Taniec',
  'Biznes',
  'Luksus',
  'Restauracje',
  'Moda',
  'Gry',
  'Książki',
  'Zwierzęta',
  'Spacery',
  'Fotografia',
  'Sztuka',
  'Tenis',
  'Zdrowie',
  'Technologia',
  'Nocna jazda',
] as const;

export function getPersonalitySpec(id?: DatingPersonalityTypeId): DatingPersonalitySpec {
  return (
    DATING_PERSONALITY_SPECS.find((s) => s.id === id) ||
    DATING_PERSONALITY_SPECS.find((s) => s.id === 'calm')!
  );
}

export function getDefaultWhoLikesMePrefs(save?: SaveGame): DatingWhoLikesMePrefs {
  const seeking = save?.datingPortal?.playerProfile?.seekingGender || 'women';
  return {
    enabled: true,
    seekingGender: seeking,
    minAge: 18,
    maxAge: 35,
    preferredInterests: [],
    preferredPersonalities: [],
    preferredTraits: [],
    cityHint: '',
  };
}

export function matchesWhoLikesMePrefs(
  profile: DatingProfile,
  prefs: DatingWhoLikesMePrefs | undefined
): { matched: boolean; score: number } {
  if (!prefs || !prefs.enabled) return { matched: true, score: 1 };
  if (prefs.seekingGender === 'women' && profile.gender !== 'woman') return { matched: false, score: 0 };
  if (prefs.seekingGender === 'men' && profile.gender !== 'man') return { matched: false, score: 0 };
  if (profile.age < prefs.minAge || profile.age > prefs.maxAge) return { matched: false, score: 0 };
  let score = 1;
  if (prefs.cityHint.trim()) {
    const c = prefs.cityHint.trim().toLowerCase();
    if (profile.city.toLowerCase().includes(c)) score += 2;
    else score -= 0.5;
  }
  if (prefs.preferredPersonalities.length > 0) {
    if (profile.personalityType && prefs.preferredPersonalities.includes(profile.personalityType)) {
      score += 3;
    } else {
      return { matched: false, score: 0 };
    }
  }
  if (prefs.preferredInterests.length > 0) {
    const overlap = profile.interests.filter((i) => prefs.preferredInterests.includes(i)).length;
    if (overlap === 0) return { matched: false, score: 0 };
    score += overlap * 1.5;
  }
  if (prefs.preferredTraits.length > 0) {
    const tOverlap = profile.traits.filter((t) => prefs.preferredTraits.includes(t)).length;
    if (tOverlap === 0) return { matched: false, score: 0 };
    score += tOverlap;
  }
  return { matched: true, score };
}

export const DATING_PROMPT_QUESTIONS: readonly string[] = [
  'Idealna pierwsza randka to dla mnie...',
  'Najbardziej doceniam w drugiej osobie...',
  'W wolny piątkowy wieczór najczęściej...',
  'Zaskoczę Cię tym, że...',
] as const;

export const DATING_CITY_SUGGESTIONS: readonly string[] = [
  'Warszawa',
  'Kraków',
  'Wrocław',
  'Gdańsk',
  'Poznań',
  'Łódź',
  'Katowice',
  'Sopot',
] as const;

export const DATING_AVATAR_PRESET_PALETTES: ReadonlyArray<{
  id: string;
  label: string;
  bgFrom: string;
  bgTo: string;
  hair: string;
  skin: string;
  outfit: string;
  accent: string;
}> = [
  { id: 'slate_blue', label: 'Miejski granat', bgFrom: '#1e293b', bgTo: '#2563eb', hair: '#1f2937', skin: '#f1c2a0', outfit: '#0f172a', accent: '#60a5fa' },
  { id: 'warm_sunset', label: 'Złoty wieczór', bgFrom: '#9a3412', bgTo: '#f59e0b', hair: '#451a03', skin: '#ecc09d', outfit: '#27272a', accent: '#fde68a' },
  { id: 'emerald_night', label: 'Szmaragd', bgFrom: '#064e3b', bgTo: '#10b981', hair: '#111827', skin: '#f4cbb0', outfit: '#18181b', accent: '#6ee7b7' },
  { id: 'crimson_sport', label: 'Karmin Sport', bgFrom: '#881337', bgTo: '#e11d48', hair: '#78350f', skin: '#f5d0b5', outfit: '#1e293b', accent: '#fda4af' },
] as const;

export interface DatingDateSpec {
  id: DatingDateTypeId;
  label: string;
  costPln: number;
  durationMinutes: number;
  description: string;
  requiresCar?: boolean;
}

export const DATING_DATE_SPECS: readonly DatingDateSpec[] = [
  {
    id: 'coffee',
    label: 'Kawa i rozmowa',
    costPln: 45,
    durationMinutes: 60,
    description: 'Kawiarnia w centrum — świetny start, żeby zbadać intencje i złapać wspólny język.',
  },
  {
    id: 'walk',
    label: 'Spacer po parku lub bulwarze',
    costPln: 0,
    durationMinutes: 60,
    description: 'Darmowy, luźny spacer na świeżym powietrzu — idealny do szczerej rozmowy.',
  },
  {
    id: 'dinner',
    label: 'Kolacja w restauracji',
    costPln: 180,
    durationMinutes: 120,
    description: 'Elegancki wieczór przy stoliku — mocno buduje atrakcyjność i zaufanie.',
  },
  {
    id: 'cinema',
    label: 'Kino i wieczorny seans',
    costPln: 95,
    durationMinutes: 130,
    description: 'Wspólny film, popcorn i rozmowa po wyjściu z sali.',
  },
  {
    id: 'car_ride',
    label: 'Przejażdżka samochodem',
    costPln: 35,
    durationMinutes: 75,
    description: 'Wieczorna trasa Twoim autem. Klasa samochodu potrafi mocno zmienić reakcję drugiej osoby.',
    requiresCar: true,
  },
] as const;

export interface GamePhotoSourceItem {
  id: string;
  dataUrl: string;
  title: string;
  defaultCategories: DatingPhotoCategoryId[];
  defaultDescription: string;
  source: DatingProfilePhoto['source'];
  metaTag?: string;
  carId?: string;
  propertyId?: string;
}

const LUXURY_BRANDS = ['BMW', 'Audi', 'Mercedes', 'Mercedes-Benz', 'Porsche', 'Ferrari', 'Lamborghini', 'Maserati', 'Rolls-Royce', 'Bentley', 'Aston Martin'];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function goalToLegacyLookingFor(goal: DatingGoalId): DatingLookingFor {
  return DATING_GOAL_SPECS.find((g) => g.id === goal)?.legacyLookingFor ?? 'coffee';
}

function legacyLookingForToGoal(lf?: DatingLookingFor): DatingGoalId {
  if (lf === 'serious') return 'relationship';
  if (lf === 'casual') return 'casual';
  if (lf === 'friends') return 'friends';
  return 'dating';
}

export function getDefaultPlayerAvatarStyle(): DatingPlayerAvatarStyle {
  return {
    bgFrom: '#1e293b',
    bgTo: '#2563eb',
    hair: '#1f2937',
    skin: '#f1c2a0',
    outfit: '#0f172a',
    accent: '#60a5fa',
    hairStyle: 'quiff',
    outfitStyle: 'jacket',
    glasses: 'none',
    beard: 'stubble',
  };
}

export function getDefaultPlayerDatingProfile(save?: SaveGame): DatingPlayerProfile {
  const age = save ? Math.max(DATING_MIN_AGE, getExactAge(save.birthDate, save.currentDate).years) : 21;
  const fullName = save?.playerName?.trim() || 'Michał';
  const firstName = fullName.split(' ')[0] || fullName;
  const currentDate = save?.currentDate || '2026-09-01';
  return {
    isActive: true,
    gender: 'man',
    seekingGender: 'women',
    displayName: firstName,
    age: clamp(age, DATING_MIN_AGE, DATING_MAX_AGE),
    city: 'Warszawa',
    headline: 'Kierowca, ambitny gracz życiowy',
    relationshipStatus: 'single',
    goal: 'relationship',
    bio: 'Lubię konkretną rozmowę, nocne przejażdżki po mieście i ludzi, przy których nie trzeba nikogo udawać.',
    lookingFor: 'serious',
    smokingHabit: 'zero',
    drinkingHabit: 'occasional',
    honestyApproach: 'direct',
    interests: ['Motoryzacja', 'Kawa', 'Kino'],
    promptQuestion: DATING_PROMPT_QUESTIONS[0],
    promptAnswer: 'Dobra kawa albo wieczorna przejażdżka autem bez sprawdzania zegarka.',
    showCity: true,
    showHeadline: true,
    showAge: true,
    showWealthBadge: true,
    showCarShowcase: true,
    showHomeShowcase: true,
    showAchievements: true,
    photos: [
      {
        id: 'player_photo_init_1',
        dataUrl: GENERATED_DATING_IMAGES.playerYoung,
        title: 'Główny portret',
        categories: ['selfie_portrait', 'fashion_style'],
        description: 'Naturalne zdjęcie na miasto i wieczorne wyjścia.',
        visibility: 'public',
        isMain: true,
        source: 'preset',
        createdDate: currentDate,
      },
    ],
    avatar: getDefaultPlayerAvatarStyle(),
  };
}

function normalizePhotoCategories(raw?: DatingPhotoCategoryId[]): DatingPhotoCategoryId[] {
  const valid = new Set(DATING_PHOTO_CATEGORIES.map((c) => c.id));
  const filtered = Array.isArray(raw) ? raw.filter((c) => valid.has(c)) : [];
  return filtered.length > 0 ? Array.from(new Set(filtered)) : ['selfie_portrait'];
}

function normalizePhotos(rawPhotos: DatingProfilePhoto[] | undefined, fallbackDate: string): DatingProfilePhoto[] {
  if (!Array.isArray(rawPhotos)) return [];
  const cleaned = rawPhotos
    .filter((p) => p && typeof p.id === 'string' && typeof p.dataUrl === 'string' && p.dataUrl.length > 0)
    .slice(0, 10)
    .map((p, idx) => ({
      id: p.id,
      dataUrl: p.dataUrl,
      title: typeof p.title === 'string' && p.title.trim() ? p.title.trim() : `Zdjęcie #${idx + 1}`,
      categories: normalizePhotoCategories(p.categories),
      description: typeof p.description === 'string' ? p.description : '',
      visibility: (p.visibility === 'matches_only' || p.visibility === 'private' ? p.visibility : 'public') as DatingPhotoVisibility,
      isMain: Boolean(p.isMain),
      source: p.source || 'preset',
      metaTag: p.metaTag,
      carId: p.carId,
      propertyId: p.propertyId,
      createdDate: typeof p.createdDate === 'string' ? p.createdDate : fallbackDate,
    }));
  if (cleaned.length > 0 && !cleaned.some((p) => p.isMain)) {
    cleaned[0].isMain = true;
  }
  return cleaned;
}

export function normalizePlayerDatingProfile(
  raw?: Partial<DatingPlayerProfile>,
  save?: SaveGame
): DatingPlayerProfile {
  const def = getDefaultPlayerDatingProfile(save);
  if (!raw) return def;
  const goal: DatingGoalId =
    raw.goal && DATING_GOAL_SPECS.some((g) => g.id === raw.goal)
      ? raw.goal
      : legacyLookingForToGoal(raw.lookingFor);
  const avatar: DatingPlayerAvatarStyle = {
    ...def.avatar,
    ...(raw.avatar || {}),
  };
  const interests = Array.isArray(raw.interests)
    ? raw.interests.filter((x) => typeof x === 'string' && x.trim().length > 0).slice(0, 6)
    : def.interests;

  const normalizedPhotos =
    raw.photos !== undefined
      ? normalizePhotos(raw.photos, save?.currentDate || '2026-09-01')
      : def.photos;

  return {
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    gender: raw.gender === 'woman' || raw.gender === 'other' ? raw.gender : 'man',
    seekingGender:
      raw.seekingGender === 'men' || raw.seekingGender === 'any' ? raw.seekingGender : 'women',
    displayName: typeof raw.displayName === 'string' && raw.displayName.trim() ? raw.displayName.trim().slice(0, 32) : def.displayName,
    age: clamp(typeof raw.age === 'number' && Number.isFinite(raw.age) ? Math.round(raw.age) : def.age, DATING_MIN_AGE, DATING_MAX_AGE),
    city: typeof raw.city === 'string' ? raw.city.slice(0, 32) : def.city,
    headline: typeof raw.headline === 'string' ? raw.headline.slice(0, 60) : def.headline,
    relationshipStatus:
      raw.relationshipStatus && DATING_STATUS_SPECS.some((s) => s.id === raw.relationshipStatus)
        ? raw.relationshipStatus
        : def.relationshipStatus,
    goal,
    bio: typeof raw.bio === 'string' ? raw.bio.slice(0, 320) : def.bio,
    lookingFor: goalToLegacyLookingFor(goal),
    smokingHabit: raw.smokingHabit === 'occasional' || raw.smokingHabit === 'party' ? raw.smokingHabit : 'zero',
    drinkingHabit: raw.drinkingHabit === 'zero' || raw.drinkingHabit === 'social' ? raw.drinkingHabit : 'occasional',
    honestyApproach: raw.honestyApproach === 'calm' || raw.honestyApproach === 'spontaneous' ? raw.honestyApproach : 'direct',
    interests,
    promptQuestion: typeof raw.promptQuestion === 'string' && raw.promptQuestion ? raw.promptQuestion : def.promptQuestion,
    promptAnswer: typeof raw.promptAnswer === 'string' ? raw.promptAnswer.slice(0, 180) : def.promptAnswer,
    showCity: raw.showCity !== undefined ? Boolean(raw.showCity) : true,
    showHeadline: raw.showHeadline !== undefined ? Boolean(raw.showHeadline) : true,
    showAge: raw.showAge !== undefined ? Boolean(raw.showAge) : true,
    showWealthBadge: raw.showWealthBadge !== undefined ? Boolean(raw.showWealthBadge) : true,
    showCarShowcase: raw.showCarShowcase !== undefined ? Boolean(raw.showCarShowcase) : true,
    showHomeShowcase: raw.showHomeShowcase !== undefined ? Boolean(raw.showHomeShowcase) : true,
    showAchievements: raw.showAchievements !== undefined ? Boolean(raw.showAchievements) : true,
    photos: normalizedPhotos,
    avatar,
  };
}

function defaultStatsForProfile(profile?: DatingProfile): DatingRelationshipStats {
  const isUninterested = profile?.trueIntentions.includes('not_interested');
  return {
    sympathy: isUninterested ? 22 : 46,
    trust: isUninterested ? 25 : 42,
    attraction: isUninterested ? 28 : 50,
    interest: isUninterested ? 18 : 48,
    commitment: 20,
    jealousy: 5,
    attachment: isUninterested ? 12 : 34,
  };
}

function defaultPlayerPerspective(profile?: DatingProfile): DatingPlayerPerspective {
  const base = profile?.gender === 'woman' ? 62 : 58;
  return {
    feeling: 'interesting',
    playerAttraction: base,
    playerSympathy: 56,
    playerInfatuation: 30,
    characterMatch: 55,
  };
}

function normalizeMatchRecord(raw: Partial<DatingMatchRecord>, extraSeed: number): DatingMatchRecord | null {
  if (!raw || typeof raw.profileId !== 'string') return null;
  const profile = getDatingProfileById(raw.profileId, extraSeed);
  const defStats = defaultStatsForProfile(profile);
  const defPersp = defaultPlayerPerspective(profile);
  const messages: DatingChatMessage[] = Array.isArray(raw.messages)
    ? raw.messages.filter((m) => m && typeof m.id === 'string' && typeof m.text === 'string')
    : [];

  return {
    profileId: raw.profileId,
    matchedDate: typeof raw.matchedDate === 'string' ? raw.matchedDate : '2026-09-01',
    unread: Boolean(raw.unread),
    chatStep: typeof raw.chatStep === 'number' ? raw.chatStep : 0,
    positiveScore: typeof raw.positiveScore === 'number' ? raw.positiveScore : 0,
    outcomeLabel: raw.outcomeLabel,
    messages,
    stats: {
      sympathy: clamp(raw.stats?.sympathy ?? defStats.sympathy, 0, 100),
      trust: clamp(raw.stats?.trust ?? defStats.trust, 0, 100),
      attraction: clamp(raw.stats?.attraction ?? defStats.attraction, 0, 100),
      interest: clamp(raw.stats?.interest ?? defStats.interest, 0, 100),
      commitment: clamp(raw.stats?.commitment ?? defStats.commitment, 0, 100),
      jealousy: clamp(raw.stats?.jealousy ?? defStats.jealousy, 0, 100),
      attachment: clamp(raw.stats?.attachment ?? defStats.attachment, 0, 100),
    },
    playerPerspective: {
      feeling: raw.playerPerspective?.feeling || defPersp.feeling,
      playerAttraction: clamp(raw.playerPerspective?.playerAttraction ?? defPersp.playerAttraction, 0, 100),
      playerSympathy: clamp(raw.playerPerspective?.playerSympathy ?? defPersp.playerSympathy, 0, 100),
      playerInfatuation: clamp(raw.playerPerspective?.playerInfatuation ?? defPersp.playerInfatuation, 0, 100),
      characterMatch: clamp(raw.playerPerspective?.characterMatch ?? defPersp.characterMatch, 0, 100),
      personalNote: raw.playerPerspective?.personalNote,
    },
    stage: raw.stage || 'talking',
    discoveredIntentLevel: clamp(raw.discoveredIntentLevel ?? 0, 0, 3),
    discoveredIntentClues: Array.isArray(raw.discoveredIntentClues) ? raw.discoveredIntentClues : [],
    npcFeelsTowardPlayer: raw.npcFeelsTowardPlayer || (profile?.trueIntentions.includes('not_interested') ? 'uninterested' : 'curious'),
    phoneNumberExchanged: Boolean(raw.phoneNumberExchanged),
    phoneNumber: raw.phoneNumber || profile?.phoneNumber || '+48 500 123 456',
    blocked: Boolean(raw.blocked),
    conversationDeleted: Boolean(raw.conversationDeleted),
    pendingReply: raw.pendingReply ?? null,
    ignoredStreak: Math.max(0, raw.ignoredStreak ?? 0),
    argumentActive: Boolean(raw.argumentActive),
    argumentReason: raw.argumentReason,
    datesCompleted: Math.max(0, raw.datesCompleted ?? 0),
    lastDateType: raw.lastDateType,
    lastInteractionDate: raw.lastInteractionDate,
    lastMessageMinute: raw.lastMessageMinute,
    cohabitingPropertyId: raw.cohabitingPropertyId ?? null,
    lastWealthShownPln: raw.lastWealthShownPln,
    shownCarNames: Array.isArray(raw.shownCarNames) ? raw.shownCarNames : [],
    shownHomeName: raw.shownHomeName,
    npcLifeEventCurrent: raw.npcLifeEventCurrent,
    pendingDateInvite: raw.pendingDateInvite ?? null,
    pendingMaterialWish: raw.pendingMaterialWish ?? null,
  };
}

export function getDefaultDatingPortalSettings(): DatingPortalSettings {
  return {
    notifyLikes: true,
    notifyMessages: true,
    notifyJealousy: true,
    showOnlineStatus: true,
    allowMaterialReact: true,
    autoNpcInitiatives: true,
  };
}

export function getDefaultDatingPortalState(save?: SaveGame): DatingPortalState {
  const playerProfile = getDefaultPlayerDatingProfile(save);
  return {
    filters: {
      seekingGender: playerProfile.seekingGender,
      goalFilter: 'all',
      minAge: 18,
      maxAge: 40,
      requiredTraits: [],
      cityQuery: '',
    },
    extraSeed: 0,
    likedIds: [],
    passedIds: [],
    incomingLikeIds: ['npc_zuzia_warm', 'npc_maya_sport'],
    matches: [],
    lastMatchBannerProfileId: null,
    playerProfile,
    notifications: [
      {
        id: 'notif_init_like_1',
        profileId: 'npc_zuzia_warm',
        profileName: 'Zuzia',
        type: 'like_received',
        title: 'Nowe polubienie profilu',
        body: 'Zuzia (23 l., Warszawa) polubiła Twój profil na Blisko.pl.',
        date: save?.currentDate || '2026-09-01',
        timeLabel: save ? formatGameTime(save.currentTimeMinutes) : '12:00',
        unread: true,
      },
    ],
    settings: getDefaultDatingPortalSettings(),
    activeHomeVisit: null,
    activeCompanion: null,
    lastDismissedCompanion: null,
    customNpcPhotos: {},
    pregnancy: null,
    children: [],
    lastAutonomousLikeDate: save?.currentDate || '2026-09-01',
    whoLikesMe: getDefaultWhoLikesMePrefs(save),
  };
}

export function normalizeDatingPortalState(
  raw: Partial<DatingPortalState> | undefined,
  save?: SaveGame
): DatingPortalState {
  if (!raw || typeof raw !== 'object') {
    return getDefaultDatingPortalState(save);
  }
  const extraSeed = Math.max(0, raw.extraSeed ?? 0);
  const playerProfile = normalizePlayerDatingProfile(raw.playerProfile, save);
  const minAge = clamp(raw.filters?.minAge ?? 18, DATING_MIN_AGE, DATING_MAX_AGE);
  const maxAge = clamp(Math.max(minAge, raw.filters?.maxAge ?? 40), minAge, DATING_MAX_AGE);
  const matches = Array.isArray(raw.matches)
    ? raw.matches
        .map((m) => normalizeMatchRecord(m, extraSeed))
        .filter((m): m is DatingMatchRecord => m !== null)
    : [];

  return {
    filters: {
      seekingGender:
        raw.filters?.seekingGender === 'men' || raw.filters?.seekingGender === 'any' || raw.filters?.seekingGender === 'women'
          ? raw.filters.seekingGender
          : playerProfile.seekingGender,
      goalFilter:
        raw.filters?.goalFilter && (raw.filters.goalFilter === 'all' || DATING_GOAL_SPECS.some((g) => g.id === raw.filters?.goalFilter))
          ? raw.filters.goalFilter
          : 'all',
      minAge,
      maxAge,
      requiredTraits: Array.isArray(raw.filters?.requiredTraits) ? raw.filters.requiredTraits : [],
      cityQuery: typeof raw.filters?.cityQuery === 'string' ? raw.filters.cityQuery : '',
    },
    extraSeed,
    likedIds: Array.isArray(raw.likedIds) ? raw.likedIds : [],
    passedIds: Array.isArray(raw.passedIds) ? raw.passedIds : [],
    incomingLikeIds: Array.isArray(raw.incomingLikeIds)
      ? raw.incomingLikeIds
      : ['npc_zuzia_warm', 'npc_maya_sport'],
    matches,
    lastMatchBannerProfileId: raw.lastMatchBannerProfileId ?? null,
    playerProfile,
    notifications: Array.isArray(raw.notifications) ? raw.notifications.slice(0, 40) : [],
    settings: {
      ...getDefaultDatingPortalSettings(),
      ...(raw.settings || {}),
    },
    activeHomeVisit: raw.activeHomeVisit?.active ? raw.activeHomeVisit : null,
    activeCompanion: raw.activeCompanion?.active ? raw.activeCompanion : null,
    lastDismissedCompanion: raw.lastDismissedCompanion?.profileId
      ? {
          profileId: raw.lastDismissedCompanion.profileId,
          dismissedDate: raw.lastDismissedCompanion.dismissedDate || save?.currentDate || '2026-09-01',
          dismissedTimeMinutes: Number(raw.lastDismissedCompanion.dismissedTimeMinutes || 720),
        }
      : null,
    customNpcPhotos:
      raw.customNpcPhotos && typeof raw.customNpcPhotos === 'object' && !Array.isArray(raw.customNpcPhotos)
        ? raw.customNpcPhotos
        : {},
    pregnancy: raw.pregnancy?.active ? raw.pregnancy : null,
    children: Array.isArray(raw.children) ? raw.children : [],
    lastSimMinuteStamp: raw.lastSimMinuteStamp,
    lastAutonomousLikeDate: raw.lastAutonomousLikeDate || save?.currentDate || '2026-09-01',
    whoLikesMe: raw.whoLikesMe
      ? {
          enabled: raw.whoLikesMe.enabled !== false,
          seekingGender:
            raw.whoLikesMe.seekingGender === 'men' ||
            raw.whoLikesMe.seekingGender === 'any' ||
            raw.whoLikesMe.seekingGender === 'women'
              ? raw.whoLikesMe.seekingGender
              : playerProfile.seekingGender,
          minAge: clamp(raw.whoLikesMe.minAge ?? 18, DATING_MIN_AGE, DATING_MAX_AGE),
          maxAge: clamp(
            Math.max(raw.whoLikesMe.minAge ?? 18, raw.whoLikesMe.maxAge ?? 35),
            DATING_MIN_AGE,
            DATING_MAX_AGE
          ),
          preferredInterests: Array.isArray(raw.whoLikesMe.preferredInterests)
            ? raw.whoLikesMe.preferredInterests
            : [],
          preferredPersonalities: Array.isArray(raw.whoLikesMe.preferredPersonalities)
            ? raw.whoLikesMe.preferredPersonalities
            : [],
          preferredTraits: Array.isArray(raw.whoLikesMe.preferredTraits)
            ? raw.whoLikesMe.preferredTraits
            : [],
          cityHint: typeof raw.whoLikesMe.cityHint === 'string' ? raw.whoLikesMe.cityHint : '',
        }
      : getDefaultWhoLikesMePrefs(save),
  };
}

export function ensureDatingPortalState(save: SaveGame): DatingPortalState {
  return normalizeDatingPortalState(save.datingPortal, save);
}

export function getUnreadDatingMatchesCount(save: SaveGame): number {
  const dp = save.datingPortal;
  if (!dp) return 0;
  const unreadMatches = Array.isArray(dp.matches)
    ? dp.matches.filter((m) => m.unread && !m.blocked && !m.conversationDeleted).length
    : 0;
  const unreadNotifs = Array.isArray(dp.notifications)
    ? dp.notifications.filter((n) => n.unread).length
    : 0;
  return unreadMatches + unreadNotifs;
}

// ============================================================================
// MATERIAL STATUS, CARS, HOUSING & GAME PHOTO INTEGRATION
// ============================================================================

export function evaluatePlayerMaterialShowcase(save: SaveGame): {
  cashBalance: number;
  bankBalance: number;
  totalLiquidPln: number;
  bestCar: { id: string; label: string; brand: string; valuePln: number; isLuxuryBrand: boolean; photoUrl?: string } | null;
  housingStatus: 'parents' | 'rented' | 'owned' | 'homeless';
  housingLabel: string;
  hasOwnHome: boolean;
  luxuryScore: number;
} {
  const cashBalance = Math.max(0, save.cashBalance || 0);
  const bankBalance = Math.max(0, save.balance || 0);
  const totalLiquidPln = cashBalance + bankBalance;
  const ownedCars = (save.ownedCars || []).filter((c) => !c.confiscatedByPolice);
  let bestCar: {
    id: string;
    label: string;
    brand: string;
    valuePln: number;
    isLuxuryBrand: boolean;
    photoUrl?: string;
  } | null = null;
  for (const car of ownedCars) {
    const val = car.purchasePrice || car.currentValue || 0;
    const brand = car.config.brand;
    const isLux =
      LUXURY_BRANDS.some((b) => brand.toLowerCase().includes(b.toLowerCase())) || val >= 140000;
    if (!bestCar || val > bestCar.valuePln) {
      bestCar = {
        id: car.id,
        label: `${car.config.brand} ${car.config.modelName}`,
        brand,
        valuePln: val,
        isLuxuryBrand: isLux,
        photoUrl: car.config.photoUrl,
      };
    }
  }
  const housing = getAdulthoodHousingState(save);
  const hasOwnHome = housing.livingStatus === 'rented' || housing.livingStatus === 'owned';
  let luxuryScore = 0;
  if (totalLiquidPln >= 150000) luxuryScore += 40;
  else if (totalLiquidPln >= 50000) luxuryScore += 22;
  else if (totalLiquidPln >= 15000) luxuryScore += 10;
  if (bestCar?.isLuxuryBrand) luxuryScore += 40;
  else if (bestCar) luxuryScore += 15;
  if (housing.livingStatus === 'owned') luxuryScore += 25;
  else if (housing.livingStatus === 'rented') luxuryScore += 12;

  return {
    cashBalance,
    bankBalance,
    totalLiquidPln,
    bestCar,
    housingStatus: housing.livingStatus,
    housingLabel: housing.currentAddress,
    hasOwnHome,
    luxuryScore: clamp(luxuryScore, 0, 100),
  };
}

export function doesNpcLikePlayerBack(save: SaveGame, profile: DatingProfile): boolean {
  const dp = ensureDatingPortalState(save);
  if (dp.incomingLikeIds.includes(profile.id)) return true;
  if (profile.trueIntentions.includes('not_interested')) return false;
  const mat = evaluatePlayerMaterialShowcase(save);
  const hasCarPhoto = dp.playerProfile.photos.some((p) => p.categories.includes('vehicles'));
  const hasLuxPhoto = dp.playerProfile.photos.some((p) => p.categories.includes('luxury_achievements'));

  if (profile.personalityType === 'gold_digger' || profile.wealthPreference === 'luxury_seeker') {
    const carOk =
      Boolean(mat.bestCar) &&
      (mat.bestCar!.isLuxuryBrand ||
        mat.bestCar!.valuePln >= Math.min(85000, profile.luxuryUnlockMinCarPln ?? 95000));
    const wealthOk = mat.totalLiquidPln >= Math.min(35000, profile.luxuryUnlockMinWealthPln ?? 45000);
    // Exploitative gold-diggers also occasionally swipe right just to test/tempt the player if player has decent funds
    if (mat.totalLiquidPln >= 12000 && (dp.playerProfile.showCarShowcase || dp.playerProfile.showWealthBadge || hasCarPhoto || hasLuxPhoto)) {
      return true;
    }
    return (carOk || wealthOk) && (dp.playerProfile.showCarShowcase || dp.playerProfile.showWealthBadge || hasCarPhoto || hasLuxPhoto);
  }
  const prefsMatch = matchesWhoLikesMePrefs(profile, dp.whoLikesMe);
  if (prefsMatch.matched && prefsMatch.score >= 3) return true;
  if (
    profile.personalityType === 'submissive' ||
    profile.personalityType === 'kind' ||
    profile.personalityType === 'laid_back' ||
    profile.personalityType === 'party'
  ) {
    return true;
  }
  return profile.likesPlayerBack;
}

const CUTE_SUFFIX_POOL = ['UwU', 'hshsshsh', '<3', '🫶', '👉👈'] as const;

export function maybeAppendCuteMessageSuffix(
  text: string,
  profile: DatingProfile,
  match?: DatingMatchRecord | null,
  forceSweet = false
): string {
  const clean = text.trim();
  if (!clean) return clean;
  if (/(UwU|hshsshsh|<3|🫶|👉👈)\s*$/i.test(clean)) return clean;

  const isSweetPersonality =
    profile.personalityType === 'romantic' ||
    profile.personalityType === 'shy' ||
    profile.personalityType === 'submissive' ||
    profile.personalityType === 'kind' ||
    profile.chatStyle === 'warm' ||
    profile.chatStyle === 'flirty';
  const prob = forceSweet ? 0.62 : isSweetPersonality ? 0.36 : 0.16;
  if (Math.random() > prob) return clean;
  // Slightly higher chance when match is warm/friendly
  if (!forceSweet && match && match.argumentActive) return clean;
  const suffix = CUTE_SUFFIX_POOL[Math.floor(Math.random() * CUTE_SUFFIX_POOL.length)];
  return `${clean} ${suffix}`;
}

export function isExploitativeMoneySeeker(
  profile: DatingProfile,
  match?: DatingMatchRecord | null
): boolean {
  const wantsMoney =
    profile.personalityType === 'gold_digger' ||
    profile.trueIntentions.includes('money_luxury') ||
    profile.trueIntentions.includes('rich_partner') ||
    profile.wealthPreference === 'luxury_seeker';
  if (!wantsMoney) return false;
  if (profile.trueIntentions.includes('true_love')) return false;
  if (match && match.npcFeelsTowardPlayer === 'in_love' && match.stats.commitment >= 68) {
    return false;
  }
  return true;
}

const MATERIAL_WISH_TEMPLATES: Array<{
  emoji: string;
  label: string;
  category: DatingMaterialWish['category'];
  costPln: number;
  pitchWoman: string;
  pitchMan: string;
}> = [
  {
    emoji: '🛍️',
    label: 'Perfumy z butiku',
    category: 'gift',
    costPln: 480,
    pitchWoman: 'Kotku… widziałam dziś cudowne perfumy, które pachną dokładnie tak jak ja lubię na nocnych spotkaniach 😘 Kupisz mi je, a wieczorem Ci się słodko odwdzięczę? 💋',
    pitchMan: 'Skarbie, wpadł mi w oko luksusowy zapach w butiku… sprawisz mi taki mały prezent? Obiecuję wyjątkowo gorący wieczór we dwoje 🔥',
  },
  {
    emoji: '👜',
    label: 'Elegancka torebka / zegarek',
    category: 'shopping',
    costPln: 980,
    pitchWoman: 'Misiu, jesteś taki przystojny kiedy nie patrzysz na metkę 😉 Dorzucisz mi do nowej torebki? Wtedy na pewno założę tę krótką sukienkę specjalnie dla Ciebie 💃🔥',
    pitchMan: 'Kochanie, marzy mi się nowy dodatek z salonu… przy Tobie czuję, że mogę wszystko. Rozpieścisz mnie dziś trochę? 💎😉',
  },
  {
    emoji: '🥂',
    label: 'Kolacja VIP z szampanem',
    category: 'luxury_date',
    costPln: 620,
    pitchWoman: 'Mam dziś na Ciebie straszną ochotę… ale najpierw zabierz mnie na szampana do najlepszej restauracji, przystojniaku 🥂💋',
    pitchMan: 'Wyglądasz dziś tak kusząco, że najchętniej porwałbym Cię na kolację z szampanem na Twój rachunek, a potem nie wypuścił z objęć 😉🥂',
  },
  {
    emoji: '💳',
    label: 'Kieszonkowe na zachcianki',
    category: 'transfer',
    costPln: 550,
    pitchWoman: 'Hej kochanie 😘 Myślałam właśnie o Tobie i mam małą zachciankę w salonie beauty… przelejesz mi na drobiazgi? Będę potem cała dla Ciebie ❤️‍🔥',
    pitchMan: 'Hej skarbie ✨ Brakuje mi dosłownie chwili luksusu dzisiaj — ogarniesz mi mały przelew, a wieczorem pokażę Ci jak bardzo potrafię być wdzięczny 😏🔥',
  },
];

export function buildMaterialWishForMatch(
  profile: DatingProfile,
  currentDate: string,
  variantIndex = 0
): DatingMaterialWish {
  const tpl = MATERIAL_WISH_TEMPLATES[Math.abs(variantIndex) % MATERIAL_WISH_TEMPLATES.length];
  return {
    id: uid('wish'),
    emoji: tpl.emoji,
    label: tpl.label,
    category: tpl.category,
    costPln: tpl.costPln,
    seductivePitch: profile.gender === 'man' ? tpl.pitchMan : tpl.pitchWoman,
    createdDate: currentDate,
  };
}

export function triggerExploitativeSeduction(
  save: SaveGame,
  profileId: string
): { nextState: SaveGame; triggered: boolean; feedback: string } {
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  const match = dp.matches.find((m) => m.profileId === profileId && !m.blocked);
  if (!profile || !match) {
    return { nextState: save, triggered: false, feedback: 'Brak aktywnej relacji.' };
  }
  const wish = buildMaterialWishForMatch(profile, save.currentDate, match.messages.length + save.currentTimeMinutes);
  const seductiveLines = [
    `${profile.name} przysuwa się bardzo blisko, patrzy Ci prosto w oczy i szepcze na ucho: „${wish.seductivePitch}”`,
    `${profile.name} gładzi Cię po dłoni i mruga zalotnie: „${wish.seductivePitch}”`,
  ];
  const line = seductiveLines[Math.floor(Math.random() * seductiveLines.length)];
  const timeLabel = formatGameTime(save.currentTimeMinutes);

  const nextMatch: DatingMatchRecord = {
    ...match,
    pendingMaterialWish: wish,
    unread: true,
    stats: applyStatDelta(match.stats, { attraction: 5, interest: 4 }),
    playerPerspective: {
      ...match.playerPerspective,
      playerAttraction: clamp(match.playerPerspective.playerAttraction + 6, 0, 100),
      playerInfatuation: clamp(match.playerPerspective.playerInfatuation + 7, 0, 100),
    },
    messages: [
      ...match.messages.slice(-45),
      {
        id: uid('dmsg_sed'),
        sender: 'girl',
        text: wish.seductivePitch,
        timeLabel,
        date: save.currentDate,
      },
    ],
  };

  return {
    nextState: {
      ...save,
      arousalLevel: clamp((save.arousalLevel ?? 0) + 14, 0, 100),
      datingPortal: {
        ...dp,
        activeCompanion:
          dp.activeCompanion?.active && dp.activeCompanion.profileId === profileId
            ? {
                ...dp.activeCompanion,
                lastActionLabel: 'Uwodzi Cię 💎',
                lastReactionText: line,
                lastReactionAccepted: true,
                mood: clamp(dp.activeCompanion.mood + 6, 0, 100),
                animationToken: dp.activeCompanion.animationToken + 1,
              }
            : dp.activeCompanion,
        matches: dp.matches.map((m) => (m.profileId === profileId ? nextMatch : m)),
      },
    },
    triggered: true,
    feedback: line,
  };
}

export function fulfillMaterialWish(
  save: SaveGame,
  profileId: string,
  payMethod: 'bank' | 'cash' = 'bank'
): { nextState: SaveGame; paid: boolean; feedback: string } {
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  const match = dp.matches.find((m) => m.profileId === profileId && !m.blocked);
  const wish = match?.pendingMaterialWish;
  if (!profile || !match || !wish) {
    return { nextState: save, paid: false, feedback: 'Brak aktywnej zachcianki do spełnienia.' };
  }
  const cashNow = save.cash ?? 0;
  const available = payMethod === 'cash' ? cashNow : save.bankBalance;
  if (available < wish.costPln) {
    return {
      nextState: save,
      paid: false,
      feedback: `Brakuje środków (${payMethod === 'cash' ? 'gotówka' : 'konto'}): potrzeba ${formatPLN(wish.costPln)}.`,
    };
  }

  const nextBank = payMethod === 'bank' ? save.bankBalance - wish.costPln : save.bankBalance;
  const nextCash = payMethod === 'cash' ? cashNow - wish.costPln : cashNow;
  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const rewardLine =
    profile.gender === 'man'
      ? `„Uwielbiam kiedy tak o mnie dbasz, kochanie! Chodź tu bliżej…” — ${profile.name} całuje Cię gorąco w szyję i szepcze obietnicę wyjątkowej nocy 🔥💋`
      : `„Jejku, jesteś cudowny, kochanie! ❤️‍🔥” — ${profile.name} obejmuje Cię za szyję, całuje namiętnie i mruga kusząco: „Dzisiaj jestem cała Twoja…” 💋🔥`;

  const nextStats = applyStatDelta(match.stats, {
    attraction: 10,
    interest: 12,
    sympathy: 7,
    attachment: 4,
    commitment: 1,
  });

  const nextMatch: DatingMatchRecord = {
    ...match,
    pendingMaterialWish: null,
    stats: nextStats,
    npcFeelsTowardPlayer: computeNpcFeels(profile, nextStats, match.argumentActive),
    playerPerspective: {
      ...match.playerPerspective,
      playerAttraction: clamp(match.playerPerspective.playerAttraction + 9, 0, 100),
      playerInfatuation: clamp(match.playerPerspective.playerInfatuation + 12, 0, 100),
    },
    messages: [
      ...match.messages.slice(-45),
      {
        id: uid('dmsg_wish_p'),
        sender: 'system',
        text: `💸 Spełniono zachciankę (${wish.emoji} ${wish.label}): -${formatPLN(wish.costPln)}`,
        timeLabel,
        date: save.currentDate,
      },
      {
        id: uid('dmsg_wish_g'),
        sender: 'girl',
        text: rewardLine,
        timeLabel,
        date: save.currentDate,
      },
    ],
  };

  return {
    nextState: {
      ...save,
      bankBalance: nextBank,
      cash: nextCash,
      happiness: clamp((save.happiness ?? 60) + 10, 0, 100),
      stress: clamp((save.stress ?? 20) - 10, 0, 100),
      arousalLevel: clamp((save.arousalLevel ?? 0) + 22, 0, 100),
      datingPortal: {
        ...dp,
        activeCompanion:
          dp.activeCompanion?.active && dp.activeCompanion.profileId === profileId
            ? {
                ...dp.activeCompanion,
                lastActionLabel: 'Rozpieszczona prezentem 💎',
                lastReactionText: rewardLine,
                lastReactionAccepted: true,
                mood: 100,
                warmth: clamp(dp.activeCompanion.warmth + 12, 0, 100),
                animationToken: dp.activeCompanion.animationToken + 1,
              }
            : dp.activeCompanion,
        matches: dp.matches.map((m) => (m.profileId === profileId ? nextMatch : m)),
      },
    },
    paid: true,
    feedback: `${wish.emoji} Wydano ${formatPLN(wish.costPln)}! ${rewardLine}`,
  };
}

export function declineMaterialWish(save: SaveGame, profileId: string): { nextState: SaveGame; feedback: string } {
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  const match = dp.matches.find((m) => m.profileId === profileId);
  if (!profile || !match || !match.pendingMaterialWish) {
    return { nextState: save, feedback: 'Brak zachcianki do odrzucenia.' };
  }
  const reply = `„Oj, serio? Myślałam, że masz trochę więcej luzu z kasą… może następnym razem się wykażesz 😉”`;
  const nextStats = applyStatDelta(match.stats, { interest: -6, sympathy: -4 });
  const timeLabel = formatGameTime(save.currentTimeMinutes);

  return {
    nextState: {
      ...save,
      datingPortal: {
        ...dp,
        matches: dp.matches.map((m) =>
          m.profileId === profileId
            ? {
                ...m,
                pendingMaterialWish: null,
                stats: nextStats,
                messages: [
                  ...m.messages.slice(-45),
                  {
                    id: uid('dmsg_wish_no'),
                    sender: 'girl',
                    text: reply,
                    timeLabel,
                    date: save.currentDate,
                  },
                ],
              }
            : m
        ),
      },
    },
    feedback: `${profile.name}: ${reply}`,
  };
}

export function updateWhoLikesMePrefs(
  save: SaveGame,
  patch: Partial<DatingWhoLikesMePrefs>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const current = dp.whoLikesMe || getDefaultWhoLikesMePrefs(save);
  let minAge = patch.minAge ?? current.minAge;
  let maxAge = patch.maxAge ?? current.maxAge;
  minAge = clamp(Math.round(minAge), DATING_MIN_AGE, DATING_MAX_AGE);
  maxAge = clamp(Math.round(maxAge), DATING_MIN_AGE, DATING_MAX_AGE);
  if (minAge > maxAge) {
    if (patch.minAge !== undefined) maxAge = minAge;
    else minAge = maxAge;
  }
  return {
    ...save,
    datingPortal: {
      ...dp,
      whoLikesMe: {
        ...current,
        ...patch,
        minAge,
        maxAge,
      },
    },
  };
}

export function generateMatchingLikesNow(save: SaveGame, count = 4): {
  nextState: SaveGame;
  addedCount: number;
  feedback: string;
} {
  const dp = ensureDatingPortalState(save);
  const prefs = dp.whoLikesMe || getDefaultWhoLikesMePrefs(save);
  const catalog = getDatingCatalog(dp.extraSeed);
  const candidates = catalog
    .filter(
      (p) =>
        !dp.likedIds.includes(p.id) &&
        !dp.passedIds.includes(p.id) &&
        !dp.incomingLikeIds.includes(p.id) &&
        !dp.matches.some((m) => m.profileId === p.id)
    )
    .map((p) => ({ p, m: matchesWhoLikesMePrefs(p, prefs) }))
    .filter((item) => item.m.matched)
    .sort((a, b) => b.m.score - a.m.score);

  const picked = candidates.slice(0, Math.max(1, count));
  if (picked.length === 0) {
    return {
      nextState: save,
      addedCount: 0,
      feedback: 'Brak wolnych profili spełniających te wymagania — poszerz wiek, hobby lub charaktery.',
    };
  }
  const timeLabel = formatGameTime(save.currentTimeMinutes);
  let nextNotifs = dp.notifications;
  const addedIds = picked.map(({ p }) => {
    const pSpec = getPersonalitySpec(p.personalityType);
    nextNotifs = pushDatingNotification(
      nextNotifs,
      {
        profileId: p.id,
        profileName: p.name,
        type: 'like_received',
        title: `${p.name} polubił/a Twój profil`,
        body: `${pSpec.emoji} ${pSpec.label} · ${p.age} l., ${p.city} — pasuje do Twoich preferencji!`,
        date: save.currentDate,
        timeLabel,
        unread: true,
      },
      dp.settings.notifyLikes
    );
    return p.id;
  });

  return {
    nextState: {
      ...save,
      datingPortal: {
        ...dp,
        incomingLikeIds: [...addedIds, ...dp.incomingLikeIds].slice(0, 24),
        notifications: nextNotifs,
      },
    },
    addedCount: picked.length,
    feedback: `Nowe polubienia pasujące do Twoich ustawień: +${picked.length} osób!`,
  };
}

export function getAvailableGamePhotoSources(save: SaveGame): GamePhotoSourceItem[] {
  const items: GamePhotoSourceItem[] = [];
  // 1. Player's saved gallery photos
  for (const gp of save.galleryPhotos || []) {
    items.push({
      id: `gal_${gp.id}`,
      dataUrl: gp.dataUrl,
      title: gp.title || 'Zdjęcie z galerii',
      defaultCategories: ['friends_daily', 'travel_vacation'],
      defaultDescription: `${gp.scenery || 'Kadr z telefonu'} (${gp.date})`,
      source: 'gallery',
    });
  }
  // 2. Player's owned cars
  for (const car of (save.ownedCars || []).filter((c) => !c.confiscatedByPolice)) {
    const imgUrl = car.config.photoUrl || GENERATED_DATING_IMAGES.maserati;
    items.push({
      id: `car_${car.id}`,
      dataUrl: imgUrl,
      title: `${car.config.brand} ${car.config.modelName}`,
      defaultCategories: ['vehicles', 'luxury_achievements'],
      defaultDescription: `Mój samochód: ${car.config.brand} ${car.config.modelName} (${car.config.hp} KM, tablice ${car.plateNumber}).`,
      source: 'game_car',
      metaTag: `${car.config.brand} · ${formatPLN(car.purchasePrice || car.currentValue || 0)}`,
      carId: car.id,
    });
  }
  // 3. Player's apartment / house if rented or owned
  const housing = getAdulthoodHousingState(save);
  if (housing.livingStatus === 'rented' || housing.livingStatus === 'owned') {
    const propId = housing.activeRentalPropertyId || save.realEstate?.propertyId;
    const prop = propId ? getPropertyById(propId) : null;
    items.push({
      id: `home_${propId || 'apt'}`,
      dataUrl: GENERATED_DATING_IMAGES.apartment,
      title: prop ? prop.shortName : 'Moje mieszkanie',
      defaultCategories: ['home_interiors', 'luxury_achievements'],
      defaultDescription: `Własny kąt: ${prop ? `${prop.name} (${prop.district})` : housing.currentAddress}.`,
      source: 'game_home',
      propertyId: propId || undefined,
    });
  }
  // 4. Built-in lifestyle / achievement / travel assets
  items.push(
    {
      id: 'preset_player_portrait',
      dataUrl: GENERATED_DATING_IMAGES.playerYoung,
      title: 'Portret miejski',
      defaultCategories: ['selfie_portrait', 'fashion_style'],
      defaultDescription: 'Kadr w miejskim stylu przed wyjściem na miasto.',
      source: 'preset',
    },
    {
      id: 'preset_apartment_chill',
      dataUrl: GENERATED_DATING_IMAGES.apartment,
      title: 'Wieczór w apartamencie',
      defaultCategories: ['home_interiors', 'friends_daily'],
      defaultDescription: 'Spokojny wieczór w dobrym klimacie i przy muzyce.',
      source: 'game_lifestyle',
    },
    {
      id: 'preset_nightlife_success',
      dataUrl: GENERATED_DATING_IMAGES.casino,
      title: 'Wieczorne osiągnięcia i miasto nocą',
      defaultCategories: ['luxury_achievements', 'pets_food_party'],
      defaultDescription: `Stan konta i wolność finansowa: ${formatPLN((save.balance || 0) + (save.cashBalance || 0))}.`,
      source: 'game_lifestyle',
    }
  );
  return items;
}

// ============================================================================
// PLAYER PROFILE & PHOTO STUDIO MUTATIONS
// ============================================================================

export function createOrUpdatePlayerProfile(
  save: SaveGame,
  patch: Partial<DatingPlayerProfile>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const nextProfile = normalizePlayerDatingProfile(
    {
      ...dp.playerProfile,
      ...patch,
      isActive: patch.isActive !== undefined ? patch.isActive : true,
    },
    save
  );
  return {
    ...save,
    datingPortal: {
      ...dp,
      playerProfile: nextProfile,
      filters: {
        ...dp.filters,
        seekingGender: patch.seekingGender ?? dp.filters.seekingGender,
      },
    },
  };
}

export function deletePlayerDatingProfile(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      lastMatchBannerProfileId: null,
      activeHomeVisit: null,
      playerProfile: {
        ...dp.playerProfile,
        isActive: false,
      },
    },
  };
}

export function addPlayerDatingPhoto(
  save: SaveGame,
  input: {
    dataUrl: string;
    title: string;
    categories: DatingPhotoCategoryId[];
    description: string;
    visibility: DatingPhotoVisibility;
    source: DatingProfilePhoto['source'];
    metaTag?: string;
    carId?: string;
    propertyId?: string;
    makeMain?: boolean;
  }
): SaveGame {
  const dp = ensureDatingPortalState(save);
  if (dp.playerProfile.photos.length >= 10) return save;
  const newPhoto: DatingProfilePhoto = {
    id: uid('dphoto'),
    dataUrl: input.dataUrl,
    title: input.title.trim() || 'Moje zdjęcie',
    categories: normalizePhotoCategories(input.categories),
    description: input.description.trim(),
    visibility: input.visibility,
    isMain: Boolean(input.makeMain || dp.playerProfile.photos.length === 0),
    source: input.source,
    metaTag: input.metaTag,
    carId: input.carId,
    propertyId: input.propertyId,
    createdDate: save.currentDate,
  };
  let nextPhotos = newPhoto.isMain
    ? [newPhoto, ...dp.playerProfile.photos.map((p) => ({ ...p, isMain: false }))]
    : [...dp.playerProfile.photos, newPhoto];
  nextPhotos = nextPhotos.slice(0, 10);
  return createOrUpdatePlayerProfile(save, { photos: nextPhotos });
}

export function updatePlayerDatingPhoto(
  save: SaveGame,
  photoId: string,
  patch: Partial<Pick<DatingProfilePhoto, 'title' | 'categories' | 'description' | 'visibility' | 'dataUrl' | 'source' | 'metaTag'>>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const nextPhotos = dp.playerProfile.photos.map((p) =>
    p.id === photoId
      ? {
          ...p,
          ...patch,
          categories: patch.categories ? normalizePhotoCategories(patch.categories) : p.categories,
        }
      : p
  );
  return createOrUpdatePlayerProfile(save, { photos: nextPhotos });
}

export function setMainPlayerDatingPhoto(save: SaveGame, photoId: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  const target = dp.playerProfile.photos.find((p) => p.id === photoId);
  if (!target) return save;
  const others = dp.playerProfile.photos.filter((p) => p.id !== photoId).map((p) => ({ ...p, isMain: false }));
  return createOrUpdatePlayerProfile(save, {
    photos: [{ ...target, isMain: true }, ...others],
  });
}

export function movePlayerDatingPhoto(
  save: SaveGame,
  photoId: string,
  direction: 'up' | 'down'
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const list = [...dp.playerProfile.photos];
  const idx = list.findIndex((p) => p.id === photoId);
  if (idx < 0) return save;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= list.length) return save;
  const [moved] = list.splice(idx, 1);
  list.splice(targetIdx, 0, moved);
  const normalized = list.map((p, i) => ({ ...p, isMain: i === 0 }));
  return createOrUpdatePlayerProfile(save, { photos: normalized });
}

export function deletePlayerDatingPhoto(save: SaveGame, photoId: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  const remaining = dp.playerProfile.photos.filter((p) => p.id !== photoId);
  if (remaining.length > 0 && !remaining.some((p) => p.isMain)) {
    remaining[0] = { ...remaining[0], isMain: true };
  }
  return createOrUpdatePlayerProfile(save, { photos: remaining });
}

// ============================================================================
// DISCOVERY, FILTERS, LIKES & PASSES
// ============================================================================

export function filterDatingProfiles(
  profiles: DatingProfile[],
  filters: DatingPortalFilters,
  options?: { excludeIds?: Set<string> }
): DatingProfile[] {
  const q = filters.cityQuery.trim().toLowerCase();
  return profiles.filter((p) => {
    if (options?.excludeIds?.has(p.id)) return false;
    if (filters.seekingGender === 'women' && p.gender !== 'woman') return false;
    if (filters.seekingGender === 'men' && p.gender !== 'man') return false;
    if (filters.goalFilter !== 'all' && p.goal !== filters.goalFilter) return false;
    if (p.age < filters.minAge || p.age > filters.maxAge) return false;
    for (const trait of filters.requiredTraits) {
      if (!p.traits.includes(trait)) return false;
    }
    if (q) {
      const hay = `${p.name} ${p.city} ${p.job} ${p.bio} ${p.interests.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function updateDatingFilters(
  save: SaveGame,
  patch: Partial<DatingPortalFilters>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  let nextMin = patch.minAge ?? dp.filters.minAge;
  let nextMax = patch.maxAge ?? dp.filters.maxAge;
  nextMin = clamp(Math.round(nextMin), DATING_MIN_AGE, DATING_MAX_AGE);
  nextMax = clamp(Math.round(nextMax), DATING_MIN_AGE, DATING_MAX_AGE);
  if (nextMin > nextMax) {
    if (patch.minAge !== undefined) nextMax = nextMin;
    else nextMin = nextMax;
  }
  return {
    ...save,
    datingPortal: {
      ...dp,
      filters: {
        seekingGender: patch.seekingGender ?? dp.filters.seekingGender,
        goalFilter: patch.goalFilter ?? dp.filters.goalFilter,
        minAge: nextMin,
        maxAge: nextMax,
        requiredTraits: patch.requiredTraits ?? dp.filters.requiredTraits,
        cityQuery: patch.cityQuery ?? dp.filters.cityQuery,
      },
    },
  };
}

export function toggleDatingTraitFilter(save: SaveGame, trait: DatingTraitId): SaveGame {
  const dp = ensureDatingPortalState(save);
  const exists = dp.filters.requiredTraits.includes(trait);
  const nextTraits = exists
    ? dp.filters.requiredTraits.filter((t) => t !== trait)
    : [...dp.filters.requiredTraits, trait];
  return updateDatingFilters(save, { requiredTraits: nextTraits });
}

export function resetDatingFilters(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  return updateDatingFilters(save, {
    seekingGender: dp.playerProfile.seekingGender,
    goalFilter: 'all',
    minAge: DATING_MIN_AGE,
    maxAge: DATING_MAX_AGE,
    requiredTraits: [],
    cityQuery: '',
  });
}

function createInitialMatchRecord(save: SaveGame, profile: DatingProfile): DatingMatchRecord {
  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const mat = evaluatePlayerMaterialShowcase(save);
  const isLuxMatched = profile.wealthPreference === 'luxury_seeker' && mat.bestCar?.isLuxuryBrand;
  const stats = defaultStatsForProfile(profile);
  if (isLuxMatched) {
    stats.attraction = clamp(stats.attraction + 18, 0, 100);
    stats.interest = clamp(stats.interest + 22, 0, 100);
  }
  const openerText = isLuxMatched && mat.bestCar
    ? `Hej! Widziałam Twoje ${mat.bestCar.label} na profilu — od razu widać klasę. Wybierasz się gdzieś wieczorem?`
    : profile.openerMessage;

  return {
    profileId: profile.id,
    matchedDate: save.currentDate,
    unread: true,
    chatStep: 0,
    positiveScore: 0,
    messages: [
      {
        id: uid(`dmsg_${profile.id}`),
        sender: 'girl',
        text: openerText,
        timeLabel,
        date: save.currentDate,
      },
    ],
    stats,
    playerPerspective: defaultPlayerPerspective(profile),
    stage: 'talking',
    discoveredIntentLevel: 0,
    discoveredIntentClues: [],
    npcFeelsTowardPlayer: isLuxMatched ? 'interested' : 'curious',
    phoneNumberExchanged: false,
    phoneNumber: profile.phoneNumber,
    blocked: false,
    ignoredStreak: 0,
    argumentActive: false,
    datesCompleted: 0,
    lastInteractionDate: save.currentDate,
    npcLifeEventCurrent: profile.lifeEventsPool[0],
  };
}

function pushDatingNotification(
  list: DatingNotificationItem[],
  item: Omit<DatingNotificationItem, 'id'>,
  enabled = true
): DatingNotificationItem[] {
  if (!enabled) return list;
  return [{ ...item, id: uid('dnotif') }, ...list].slice(0, 40);
}

export function likeDatingProfile(
  save: SaveGame,
  profileId: string
): { nextState: SaveGame; matched: boolean; profileName: string } {
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!profile) {
    return { nextState: save, matched: false, profileName: '' };
  }
  const likedIds = dp.likedIds.includes(profileId) ? dp.likedIds : [...dp.likedIds, profileId];
  const passedIds = dp.passedIds.filter((id) => id !== profileId);
  const incomingLikeIds = dp.incomingLikeIds.filter((id) => id !== profileId);
  const alreadyMatched = dp.matches.some((m) => m.profileId === profileId);

  if (alreadyMatched) {
    return { nextState: save, matched: true, profileName: profile.name };
  }

  const mutual = doesNpcLikePlayerBack(save, profile);
  if (!mutual) {
    return {
      nextState: {
        ...save,
        datingPortal: {
          ...dp,
          likedIds,
          passedIds,
          lastMatchBannerProfileId: null,
        },
      },
      matched: false,
      profileName: profile.name,
    };
  }

  const newMatch = createInitialMatchRecord(save, profile);
  const notifs = pushDatingNotification(
    dp.notifications,
    {
      profileId: profile.id,
      profileName: profile.name,
      type: 'match',
      title: `Nowe dopasowanie: ${profile.name}!`,
      body: `${profile.name} (${profile.age} l., ${profile.city}) również Cię polubił/a i napisał/a pierwszą wiadomość.`,
      date: save.currentDate,
      timeLabel: formatGameTime(save.currentTimeMinutes),
      unread: true,
    },
    dp.settings.notifyMessages
  );

  return {
    nextState: {
      ...save,
      datingPortal: {
        ...dp,
        likedIds,
        passedIds,
        incomingLikeIds,
        matches: [newMatch, ...dp.matches],
        lastMatchBannerProfileId: profile.id,
        notifications: notifs,
      },
    },
    matched: true,
    profileName: profile.name,
  };
}

export function passDatingProfile(save: SaveGame, profileId: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  const nextIncoming = dp.incomingLikeIds.filter((id) => id !== profileId);
  if (dp.passedIds.includes(profileId) && nextIncoming.length === dp.incomingLikeIds.length) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      passedIds: dp.passedIds.includes(profileId) ? dp.passedIds : [...dp.passedIds, profileId],
      incomingLikeIds: nextIncoming,
      lastMatchBannerProfileId: null,
    },
  };
}

export function dismissDatingMatchBanner(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  if (!dp.lastMatchBannerProfileId) return save;
  return {
    ...save,
    datingPortal: { ...dp, lastMatchBannerProfileId: null },
  };
}

export function resetPassedAndRefreshProfiles(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      extraSeed: (dp.extraSeed + 1) % 10,
      passedIds: [],
    },
  };
}

export function markDatingMatchRead(save: SaveGame, profileId: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  const target = dp.matches.find((m) => m.profileId === profileId);
  if (!target || !target.unread) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) => (m.profileId === profileId ? { ...m, unread: false } : m)),
      notifications: dp.notifications.map((n) =>
        n.profileId === profileId ? { ...n, unread: false } : n
      ),
    },
  };
}

export function markAllDatingNotificationsRead(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      notifications: dp.notifications.map((n) => ({ ...n, unread: false })),
    },
  };
}

// ============================================================================
// PLAYER PERSPECTIVE & NPC INTENTION DISCOVERY
// ============================================================================

export function updatePlayerPerspectiveOnNpc(
  save: SaveGame,
  profileId: string,
  patch: Partial<DatingPlayerPerspective>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!profile) return save;
  const existing = dp.matches.find((m) => m.profileId === profileId);

  // If the player hasn't matched yet, create a lightweight tracked record with stage 'none' so they can still note their perspective!
  if (!existing) {
    const baseMatch = createInitialMatchRecord(save, profile);
    baseMatch.unread = false;
    baseMatch.stage = 'none';
    baseMatch.messages = [];
    baseMatch.playerPerspective = {
      ...baseMatch.playerPerspective,
      ...patch,
    };
    return {
      ...save,
      datingPortal: {
        ...dp,
        matches: [...dp.matches, baseMatch],
      },
    };
  }

  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) =>
        m.profileId === profileId
          ? {
              ...m,
              playerPerspective: {
                ...m.playerPerspective,
                ...patch,
              },
            }
          : m
      ),
    },
  };
}

function applyStatDelta(
  stats: DatingRelationshipStats,
  delta: Partial<DatingRelationshipStats>
): DatingRelationshipStats {
  return {
    sympathy: clamp(stats.sympathy + (delta.sympathy ?? 0), 0, 100),
    trust: clamp(stats.trust + (delta.trust ?? 0), 0, 100),
    attraction: clamp(stats.attraction + (delta.attraction ?? 0), 0, 100),
    interest: clamp(stats.interest + (delta.interest ?? 0), 0, 100),
    commitment: clamp(stats.commitment + (delta.commitment ?? 0), 0, 100),
    jealousy: clamp(stats.jealousy + (delta.jealousy ?? 0), 0, 100),
    attachment: clamp(stats.attachment + (delta.attachment ?? 0), 0, 100),
  };
}

function computeNpcFeels(
  profile: DatingProfile,
  stats: DatingRelationshipStats,
  argumentActive: boolean
): DatingMatchRecord['npcFeelsTowardPlayer'] {
  if (argumentActive) return 'annoyed';
  if (profile.trueIntentions.includes('not_interested') && stats.interest < 55) return 'uninterested';
  if (stats.attachment >= 75 && stats.trust >= 70 && stats.attraction >= 68) return 'in_love';
  if (stats.interest >= 58 && stats.sympathy >= 52) return 'interested';
  if (stats.trust < 32) return 'guarded';
  return 'curious';
}

function maybeAdvanceClue(
  match: DatingMatchRecord,
  profile: DatingProfile
): { level: number; clues: string[] } {
  if (match.discoveredIntentLevel >= 3) {
    return { level: 3, clues: match.discoveredIntentClues };
  }
  const nextLevel = match.discoveredIntentLevel + 1;
  const newClue = profile.intentClues[nextLevel - 1];
  const clues = newClue && !match.discoveredIntentClues.includes(newClue)
    ? [...match.discoveredIntentClues, newClue]
    : match.discoveredIntentClues;
  return { level: nextLevel, clues };
}

export function getNpcCurrentScheduleSlot(
  profile: DatingProfile,
  timeMinutes: number
): DatingNpcScheduleSlot {
  const hour = Math.floor((timeMinutes % 1440) / 60);
  return (
    profile.schedule.find((s) => hour >= s.startHour && hour < s.endHour) ||
    profile.schedule[0]
  );
}

// ============================================================================
// MESSENGER: FREE TEXT, PRESET CHOICES, WEALTH BRAGGING, DELAYED REPLIES
// ============================================================================

function analyzeFreeTextReply(
  text: string,
  profile: DatingProfile,
  match: DatingMatchRecord,
  save: SaveGame
): {
  replyText: string;
  willIgnore: boolean;
  delayMinutes: number;
  topicTag: string;
  statDelta: Partial<DatingRelationshipStats>;
  perspectiveDelta?: Partial<Pick<DatingPlayerPerspective, 'playerAttraction' | 'playerSympathy' | 'playerInfatuation' | 'characterMatch'>>;
  revealClue?: boolean;
  resolvesArgument?: boolean;
  triggerNpcDateInvite?: DatingDateTypeId;
} {
  const lower = text.toLowerCase().trim();
  const isLux = profile.wealthPreference === 'luxury_seeker' || profile.wealthPreference === 'status_curious';
  const isChar = profile.wealthPreference === 'character_first';
  const isNotInt = profile.trueIntentions.includes('not_interested');
  const slot = getNpcCurrentScheduleSlot(profile, save.currentTimeMinutes);
  const baseDelay = !slot.availableForChat ? 25 : profile.chatStyle === 'dry' ? 18 : 8;

  if (match.argumentActive) {
    if (/(przepraszam|wybacz|sorry|nie chciałem|pogódźmy|racj|żałuję)/i.test(lower)) {
      return {
        replyText: 'Doceniam, że potrafisz przeprosić wprost. Okej, dajmy sobie jeszcze chwilę spokojnej rozmowy.',
        willIgnore: false,
        delayMinutes: 10,
        topicTag: 'reconcile',
        statDelta: { sympathy: 8, trust: 7, jealousy: -10 },
        resolvesArgument: true,
      };
    }
    return {
      replyText: '',
      willIgnore: true,
      delayMinutes: 15,
      topicTag: 'argument_ignore',
      statDelta: { sympathy: -4, interest: -5 },
    };
  }

  if (isNotInt && match.stats.interest < 35 && Math.random() < 0.45) {
    return {
      replyText: '',
      willIgnore: true,
      delayMinutes: 12,
      topicTag: 'ignored',
      statDelta: { interest: -2 },
    };
  }

  // On the way / picking up
  if (/(jad[eę] po ciebie|w drodze|zaraz b[eę]d[eę]|podje[żz]d[żz]am|ju[żz] wyje[żz]d[żz]am|czekaj na mnie)/i.test(lower)) {
    return {
      replyText:
        profile.chatStyle === 'flirty'
          ? 'Super! Już się szykuję i zaraz schodzę — prowadź ostrożnie 😉'
          : 'Świetnie, dziękuję! Jestem prawie gotowa, napisz jak będziesz pod drzwiami.',
      willIgnore: false,
      delayMinutes: 3,
      topicTag: 'pickup',
      statDelta: { sympathy: 6, interest: 6, trust: 5, attachment: 3 },
      perspectiveDelta: { playerSympathy: 4 },
    };
  }

  // Traffic / running late
  if (/(kork|sp[oó][źz]ni[eę]|nie zd[aą][żz][eę]|troch[eę] p[oó][źz]niej|b[eę]d[eę] za chwil[eę])/i.test(lower)) {
    return {
      replyText:
        profile.chatStyle === 'dry'
          ? 'Okej, dzięki że dajesz znać. Poczekam jeszcze chwilę.'
          : 'Nie ma sprawy, w tym mieście korki to norma! Jedź spokojnie, poczekam na Ciebie 😊',
      willIgnore: false,
      delayMinutes: 3,
      topicTag: 'traffic_late',
      statDelta: { trust: 4, sympathy: 2 },
    };
  }

  // Bragging / material / cars in text
  if (/(bmw|audi|mercedes|porsche|ferrari|kasa|pieniądze|milion|bogat|apartament|willa|fura|hajs|auto)/i.test(lower)) {
    if (isLux) {
      return {
        replyText: 'To lubię — konkret i ambicja. Pokaż lepiej w czacie zdjęcie swojej fury albo mieszkania!',
        willIgnore: false,
        delayMinutes: 5,
        topicTag: 'wealth_talk',
        statDelta: { interest: 12, attraction: 10, sympathy: 5 },
        revealClue: true,
      };
    }
    if (isChar) {
      return {
        replyText: 'Szczerze? Pieniądze ani znaczek na masce nie robią na mnie wrażenia. Bardziej ciekawi mnie, jakim jesteś człowiekiem.',
        willIgnore: false,
        delayMinutes: baseDelay,
        topicTag: 'wealth_backfire',
        statDelta: { sympathy: -7, interest: -6, trust: -4 },
        revealClue: true,
      };
    }
    return {
      replyText: 'Fajnie, że Ci się układa, ale w rozmowie wolę naturalny luz zamiast przechwałek.',
      willIgnore: false,
      delayMinutes: baseDelay,
      topicTag: 'wealth_neutral',
      statDelta: { sympathy: -2, interest: 2 },
    };
  }

  // Asking about intentions
  if (/(szukasz|zamiar|intencj|poważn|na serio|związek|relacj|co między nami)/i.test(lower)) {
    const honestReply = profile.trueIntentions.includes('true_love')
      ? 'Nie będę kręcić — szukam kogoś na stałe, z kim można budować zaufanie i normalny związek.'
      : profile.trueIntentions.includes('money_luxury')
        ? 'Cenię mężczyzn z rozmachem, którzy zapewniają komfort i wysoki poziom. Nie ukrywam tego.'
        : profile.trueIntentions.includes('casual')
          ? 'Na ten moment najlepiej czuję się bez sztywnych deklaracji — zobaczmy, dokąd zaprowadzi nas chemia.'
          : profile.trueIntentions.includes('friendship')
            ? 'Szczerze mówiąc, na razie traktuję nas głównie jak dobrą znajomość i przyjaźń.'
            : 'Wolę dawkować takie tematy spokojnie, krok po kroku.';
    return {
      replyText: honestReply,
      willIgnore: false,
      delayMinutes: baseDelay,
      topicTag: 'intentions',
      statDelta: { trust: 6, sympathy: 4 },
      revealClue: true,
    };
  }

  // Flirt / romance / compliments
  if (/(śliczn|piękn|przystojn|seks|całow|tęskni|kocham|motyl|zauroc|flirt|usta|randk|spotk)/i.test(lower)) {
    if (match.stats.trust < 32 && profile.chatStyle === 'dry') {
      return {
        replyText: 'Trochę zwalniamy tempo, okej? Ledwo się znamy.',
        willIgnore: false,
        delayMinutes: baseDelay + 10,
        topicTag: 'flirt_early',
        statDelta: { attraction: 2, trust: -4 },
      };
    }
    return {
      replyText:
        isExploitativeMoneySeeker(profile, match)
          ? maybeAppendCuteMessageSuffix(
              'Mmm… przy Tobie od razu robi mi się cieplej 💋 Gdybyś zabrał mnie jeszcze na małe zakupy albo drinka, to już w ogóle bym oszalała ;)',
              profile,
              match
            )
          : profile.chatStyle === 'flirty'
            ? maybeAppendCuteMessageSuffix(
                'Oj, uważaj z takimi tekstami, bo naprawdę zaproszę Cię dziś bliżej siebie ;)',
                profile,
                match
              )
            : maybeAppendCuteMessageSuffix(
                'Miło to czytać... uśmiechnąłem/am się do ekranu. Kiedy w końcu widzimy się na żywo?',
                profile,
                match,
                true
              ),
      willIgnore: false,
      delayMinutes: Math.max(4, baseDelay - 4),
      topicTag: 'flirt',
      statDelta: { attraction: 8, interest: 7, sympathy: 5, attachment: 4 },
      perspectiveDelta: { playerAttraction: 4, playerInfatuation: 5 },
    };
  }

  // Rude / super dry
  if (lower.length <= 3 || /^(ok|elo|yo|siema|nuda|spadaj|whatever)$/i.test(lower)) {
    return {
      replyText: profile.chatStyle === 'dry' ? 'Aha.' : 'Krótko i oszczędnie widzę 😅 Napisz coś więcej od siebie.',
      willIgnore: lower === 'spadaj',
      delayMinutes: baseDelay + 12,
      topicTag: 'dry',
      statDelta: { interest: -5, sympathy: -3 },
    };
  }

  // Asking for phone number in free text
  if (/(numer|telefon|nr tel|zadzwoni[cć]|whatsapp|contact|kontakt po)/i.test(lower)) {
    const pSpec = getPersonalitySpec(profile.personalityType);
    if (match.phoneNumberExchanged) {
      return {
        replyText: `Już masz mój numer: ${match.phoneNumber}! Zadzwoń albo napisz, kiedy będziesz chciał/a umówić się na randkę 😊`,
        willIgnore: false,
        delayMinutes: 2,
        topicTag: 'phone_already',
        statDelta: { sympathy: 2 },
      };
    }
    const minTrust = Math.max(22, 44 + pSpec.numberTrustOffset);
    const minSymp = Math.max(26, 48 + pSpec.numberTrustOffset);
    const ready = match.datesCompleted >= 1 || (match.stats.trust >= minTrust && match.stats.sympathy >= minSymp);
    return {
      replyText: ready
        ? maybeAppendCuteMessageSuffix(
            'Chętnie się podzielę! Kliknij przycisk „Zapytaj o numer telefonu” nad czatem, żeby zapisać go w Kontaktach i móc dzwonić 📱',
            profile,
            match,
            true
          )
        : profile.personalityType === 'shy'
          ? maybeAppendCuteMessageSuffix(
              'Trochę się jeszcze peszę... popiszmy chwilę dłużej i na pewno dam Ci numer 🙈',
              profile,
              match,
              true
            )
          : profile.personalityType === 'gold_digger'
            ? 'Numeru nie daję pierwszemu lepszemu. Pokaż najpierw, że umiesz rozpieszczać… a kto wie co dalej 💎💋'
            : 'Chętnie, tylko daj mi jeszcze chwilkę, żebym poczuł/a się pewniej — popiszmy jeszcze trochę!',
      willIgnore: false,
      delayMinutes: 3,
      topicTag: 'phone_ask',
      statDelta: ready ? { trust: 4, sympathy: 4 } : { trust: 1 },
    };
  }

  // Date invite in free text when already exchanged phone number
  if (/(randk|wyskocz|kawa|kolacj|kino|spacer|spotkajmy|wyjd[zź]my|zaproponuj)/i.test(lower)) {
    const picked = pickPreferredDateTypeForProfile(profile, save);
    const pSpec = getPersonalitySpec(profile.personalityType);
    const linesByPers: Partial<Record<DatingPersonalityTypeId, string>> = {
      submissive: 'Bardzo chętnie! Wybierz miejsce, dopasuję się do Ciebie całkowicie 🌸',
      calm: 'Brzmi świetnie. Spokojne spotkanie to dokładnie to, na co mam ochotę ☕',
      laid_back: 'No pewnie! Zero spiny, wpadaj kiedy pasuje 😎',
      kind: 'Z przyjemnością! Bardzo ucieszy mnie nasze spotkanie 💛',
      gold_digger: 'Oczywiście kochanie 😘 Wybierz elegancką restaurację lub butik — nie pożałujesz wieczoru ze mną 💎💋',
      jealous: 'Tak! Ale idziemy tylko we dwoje i żadnych innych telefonów w międzyczasie 🔥',
      romantic: 'Och, nie mogę się doczekać! Wyobrażam sobie ten wieczór 🌹',
      shy: 'Ojej... dobrze, pójdę z Tobą. Trochę się denerwuję, ale bardzo chcę 🙈',
      dominant: 'Dobry pomysł. Zaproponuj konkretną godzinę albo pozwól, że ja zdecyduję 👑',
      adventurous: 'Wchodzę w to! Im więcej wrażeń, tym lepiej 🏔️',
      sarcastic: 'No w końcu zebrałeś/aś się na zaproszenie. Zobaczymy, czy dasz radę 😏',
      traditional: 'Chętnie, cenię konkretną propozycję spotkania twarzą w twarz 🏡',
      ambitious: 'Super, wyrwę chwilę z kalendarza specjalnie dla Ciebie 📈',
      party: 'Mega! A potem może jeszcze skoczymy na miasto 🎉',
    };
    return {
      replyText: maybeAppendCuteMessageSuffix(
        linesByPers[profile.personalityType || 'calm'] || `${pSpec.emoji} Chętnie się spotkam!`,
        profile,
        match,
        profile.personalityType === 'romantic' || profile.personalityType === 'shy' || profile.personalityType === 'kind'
      ),
      willIgnore: false,
      delayMinutes: 3,
      topicTag: 'date_talk',
      statDelta: { attraction: 7, sympathy: 6, interest: 8, attachment: 4 },
      triggerNpcDateInvite: match.phoneNumberExchanged ? picked : undefined,
    };
  }

  // Exploitative money-seeker active seduction in regular chat
  if (isExploitativeMoneySeeker(profile, match)) {
    const seductionReplies = [
      `Uwielbiam z Tobą rozmawiać, przystojniaku 😘 Wiesz co poprawiłoby mi humor jeszcze bardziej? Mała niespodzianka albo drink na mieście tylko we dwoje… 💋`,
      `Mam dziś dziwnie kokieteryjny nastrój 😉 Zabierzesz mnie kiedyś na zakupy, a ja zadbam o to, żebyś nie mógł oderwać ode mnie wzroku? 🔥💎`,
      `Ciągle przeglądam fajne rzeczy w butiku i myślę, jak słodko bym Ci podziękowała za mały prezent… 😏💄`,
    ];
    return {
      replyText: seductionReplies[match.messages.length % seductionReplies.length],
      willIgnore: false,
      delayMinutes: Math.max(4, baseDelay - 3),
      topicTag: 'exploitative_seduction',
      statDelta: { attraction: 7, interest: 6, sympathy: 4, attachment: 1 },
      perspectiveDelta: { playerAttraction: 5, playerInfatuation: 7 },
      revealClue: match.messages.length % 3 === 1,
    };
  }

  // Personality-flavored normal conversation
  const persReplyMap: Partial<Record<DatingPersonalityTypeId, string>> = {
    submissive: `Jak zawsze dobrze się Ciebie słucha... zrobimy tak, jak uznasz za najlepsze 🌸 ${profile.lifeEventsPool[match.messages.length % profile.lifeEventsPool.length]}`,
    jealous: `Dobrze, że piszesz! Mam nadzieję, że nie rozmawiasz teraz z nikim innym 😉 ${profile.lifeEventsPool[match.messages.length % profile.lifeEventsPool.length]}`,
    gold_digger: `Hej skarbie 😘 Zabierzesz mnie dziś na coś wyjątkowego, czy wolisz zrobić mi małą niespodziankę? 💎`,
    laid_back: `Haha, spoko vibe 😎 ${profile.lifeEventsPool[match.messages.length % profile.lifeEventsPool.length]}`,
    kind: `Jesteś naprawdę kochany/a, że pytasz 💛 ${profile.lifeEventsPool[match.messages.length % profile.lifeEventsPool.length]}`,
    shy: `Przepraszam, że czasem się zastanawiam co odpisać... bardzo lubię z Tobą pisać 🙈`,
    sarcastic: `Zaskakująco sensowna wiadomość jak na apkę randkową 😏 Opowiadaj dalej.`,
    romantic: `Kiedy czytam Twoje wiadomości, uśmiecham się sama do siebie 🌹`,
    dominant: `Konkretnie i bez lania wody — lubię to. Kiedy przechodzimy od pisania do działania? 👑`,
    party: `Brzmi ekstra! Może zbierzemy energię na wspólne wyjście wieczorem? 🎉`,
  };
  const baseNormalReplyRaw =
    (profile.personalityType && persReplyMap[profile.personalityType]) ||
    (profile.chatStyle === 'warm'
      ? `Podoba mi się jak piszesz. ${profile.lifeEventsPool[match.messages.length % profile.lifeEventsPool.length]}`
      : `Brzmi ciekawie! Opowiedz więcej, bo właśnie robię przerwę i mam chwilę na rozmowę.`);
  const baseNormalReply = maybeAppendCuteMessageSuffix(baseNormalReplyRaw, profile, match);

  const maybeAutoInvite =
    match.phoneNumberExchanged &&
    !match.pendingDateInvite &&
    match.stats.interest >= 55 &&
    match.messages.length % 4 === 2
      ? pickPreferredDateTypeForProfile(profile, save)
      : undefined;

  return {
    replyText: baseNormalReply,
    willIgnore: false,
    delayMinutes: baseDelay,
    topicTag: 'chat',
    statDelta: { sympathy: 6, trust: 5, interest: 5, attachment: 3 },
    perspectiveDelta: { playerSympathy: 4, characterMatch: 3 },
    revealClue: match.messages.length % 3 === 1,
    triggerNpcDateInvite: maybeAutoInvite,
  };
}

export function sendDatingMessage(
  save: SaveGame,
  profileId: string,
  rawText: string,
  options?: { instant?: boolean }
): SaveGame {
  const clean = rawText.trim();
  if (!clean) return save;
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  const existing = dp.matches.find((m) => m.profileId === profileId);
  if (!profile || !existing || existing.blocked) return save;

  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const playerMsg: DatingChatMessage = {
    id: uid('dmsg_p'),
    sender: 'player',
    text: clean,
    timeLabel,
    date: save.currentDate,
    statusNote: 'Wysłano',
  };

  const analysis = analyzeFreeTextReply(clean, profile, existing, save);
  const totalDayMinutes = save.currentTimeMinutes + analysis.delayMinutes;
  const dueMinute = totalDayMinutes % 1440;
  // Simple date carry-over via currentDate if past midnight handled on tick
  const instant = Boolean(options?.instant || analysis.delayMinutes <= 6);

  if (instant) {
    let nextStats = applyStatDelta(existing.stats, analysis.statDelta);
    const clueRes = analysis.revealClue ? maybeAdvanceClue(existing, profile) : { level: existing.discoveredIntentLevel, clues: existing.discoveredIntentClues };
    const nextArg = analysis.resolvesArgument ? false : existing.argumentActive;
    const msgs: DatingChatMessage[] = analysis.willIgnore
      ? [...existing.messages, { ...playerMsg, statusNote: 'Wyświetlono (bez odpowiedzi)' }]
      : [
          ...existing.messages,
          playerMsg,
          {
            id: uid('dmsg_g'),
            sender: 'girl',
            text: analysis.replyText,
            timeLabel,
            date: save.currentDate,
          },
        ];

    const updated: DatingMatchRecord = {
      ...existing,
      unread: false,
      conversationDeleted: false,
      messages: msgs,
      stats: nextStats,
      discoveredIntentLevel: clueRes.level,
      discoveredIntentClues: clueRes.clues,
      argumentActive: nextArg,
      argumentReason: nextArg ? existing.argumentReason : undefined,
      ignoredStreak: analysis.willIgnore ? existing.ignoredStreak + 1 : 0,
      npcFeelsTowardPlayer: computeNpcFeels(profile, nextStats, nextArg),
      lastInteractionDate: save.currentDate,
      pendingReply: null,
      pendingDateInvite:
        analysis.triggerNpcDateInvite && !existing.pendingDateInvite
          ? buildNpcDateInvite(profile, analysis.triggerNpcDateInvite, save.currentDate, timeLabel, 'blisko')
          : existing.pendingDateInvite,
      playerPerspective: {
        ...existing.playerPerspective,
        playerAttraction: clamp(existing.playerPerspective.playerAttraction + (analysis.perspectiveDelta?.playerAttraction ?? 0), 0, 100),
        playerSympathy: clamp(existing.playerPerspective.playerSympathy + (analysis.perspectiveDelta?.playerSympathy ?? 0), 0, 100),
        playerInfatuation: clamp(existing.playerPerspective.playerInfatuation + (analysis.perspectiveDelta?.playerInfatuation ?? 0), 0, 100),
        characterMatch: clamp(existing.playerPerspective.characterMatch + (analysis.perspectiveDelta?.characterMatch ?? 0), 0, 100),
      },
    };
    return {
      ...save,
      datingPortal: {
        ...dp,
        matches: dp.matches.map((m) => (m.profileId === profileId ? updated : m)),
      },
    };
  }

  // Schedule realistic delayed reply
  const updatedPending: DatingMatchRecord = {
    ...existing,
    unread: false,
    conversationDeleted: false,
    messages: [...existing.messages, { ...playerMsg, statusNote: 'Wyświetlono · pisze...' }],
    lastInteractionDate: save.currentDate,
    pendingReply: {
      dueDate: save.currentDate,
      dueMinute,
      playerMessageText: clean,
      replyText: analysis.replyText,
      willIgnore: analysis.willIgnore,
      topicTag: analysis.topicTag,
      statDelta: analysis.statDelta,
      perspectiveDelta: analysis.perspectiveDelta,
      revealClue: analysis.revealClue,
    },
  };

  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) => (m.profileId === profileId ? updatedPending : m)),
    },
  };
}

export function sendDatingChatChoice(
  save: SaveGame,
  profileId: string,
  optionId: string
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!match || !profile || match.blocked) return save;
  const stepOptions = profile.chatSteps[match.chatStep];
  if (!stepOptions) return save;
  const chosen = stepOptions.find((o) => o.id === optionId);
  if (!chosen) return save;

  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const nextStep = match.chatStep + 1;
  const nextScore = match.positiveScore + (chosen.positive ? 1 : 0);
  const nextStats = applyStatDelta(match.stats, {
    sympathy: chosen.positive ? 8 : -5,
    trust: chosen.positive ? 6 : -4,
    interest: chosen.positive ? 9 : -6,
    attraction: chosen.positive ? 5 : -2,
  });
  const clueRes = maybeAdvanceClue(match, profile);
  const updatedMatch: DatingMatchRecord = {
    ...match,
    unread: false,
    conversationDeleted: false,
    chatStep: nextStep,
    positiveScore: nextScore,
    stage: match.stage === 'talking' && nextStep >= 2 ? 'acquaintance' : match.stage,
    stats: nextStats,
    discoveredIntentLevel: clueRes.level,
    discoveredIntentClues: clueRes.clues,
    npcFeelsTowardPlayer: computeNpcFeels(profile, nextStats, match.argumentActive),
    lastInteractionDate: save.currentDate,
    messages: [
      ...match.messages,
      { id: uid('dmsg_p'), sender: 'player', text: chosen.playerText, timeLabel, date: save.currentDate },
      { id: uid('dmsg_g'), sender: 'girl', text: chosen.girlReply, timeLabel, date: save.currentDate },
    ],
  };

  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) => (m.profileId === profileId ? updatedMatch : m)),
    },
  };
}

export function shareWealthOrAssetInChat(
  save: SaveGame,
  profileId: string,
  shareKind: 'cash' | 'car' | 'home' | 'achievement',
  customAmountPln?: number,
  carId?: string
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!match || !profile || match.blocked) return save;

  const mat = evaluatePlayerMaterialShowcase(save);
  const timeLabel = formatGameTime(save.currentTimeMinutes);
  let playerText = '';
  let attachmentPhotoUrl: string | undefined;
  let attachmentLabel: string | undefined;
  let reaction = '';
  let delta: Partial<DatingRelationshipStats> = {};
  let nextShownCars = match.shownCarNames || [];
  let nextShownHome = match.shownHomeName;
  let nextWealthShown = match.lastWealthShownPln;

  const isMaterial = profile.wealthPreference === 'luxury_seeker' || profile.wealthPreference === 'status_curious';
  const isCharFirst = profile.wealthPreference === 'character_first';
  const isIndiff = profile.wealthPreference === 'indifferent';

  if (shareKind === 'cash') {
    const shownAmount = clamp(Math.round(customAmountPln ?? mat.totalLiquidPln), 0, Math.max(0, Math.round(mat.totalLiquidPln)));
    nextWealthShown = shownAmount;
    playerText = `Tak przy okazji — na spokojnie mogę sobie dziś pozwolić na wydatek z budżetem ${formatPLN(shownAmount)} na koncie.`;
    attachmentLabel = `Budżet: ${formatPLN(shownAmount)}`;
    if (isMaterial) {
      if (shownAmount >= 100000) {
        reaction = 'Wow, konkretne zaplecze! Od razu widać, że umiesz zadbać o poziom. Może kolacja w ten piątek?';
        delta = { interest: 18, attraction: 14, sympathy: 8 };
      } else if (shownAmount >= 25000) {
        reaction = 'Całkiem nieźle, widać że coś już działasz. Czym jeździsz na co dzień?';
        delta = { interest: 8, attraction: 5 };
      } else {
        reaction = 'Szczerze? Spodziewałam/em się trochę wyższego poziomu przed takimi deklaracjami.';
        delta = { interest: -8, attraction: -5 };
      }
    } else if (isCharFirst) {
      reaction = 'Nie musisz mi wysyłać kwot z konta... Naprawdę bardziej patrzę na to, jaki jesteś na co dzień.';
      delta = { sympathy: -8, trust: -6, interest: -5 };
    } else if (isIndiff) {
      reaction = 'Okej, fajnie, ale mnie pieniądze nie przekonują same z siebie.';
      delta = { interest: -3 };
    } else {
      reaction = 'Dobrze, że stoisz stabilnie na nogach, choć w relacji liczy się coś więcej niż samo saldo.';
      delta = { interest: shownAmount >= 30000 ? 4 : 0, trust: -2 };
    }
  } else if (shareKind === 'car') {
    const car = (save.ownedCars || []).find((c) => !c.confiscatedByPolice && (!carId || c.id === carId));
    if (!car) return save;
    const carName = `${car.config.brand} ${car.config.modelName}`;
    const isLuxCar =
      LUXURY_BRANDS.some((b) => car.config.brand.toLowerCase().includes(b.toLowerCase())) ||
      (car.purchasePrice || car.currentValue || 0) >= 130000;
    nextShownCars = Array.from(new Set([...nextShownCars, carName]));
    playerText = `Przesyłam fotkę mojego auta — ${carName} (${car.config.hp} KM). Może wieczorna przejażdżka?`;
    attachmentPhotoUrl = car.config.photoUrl || GENERATED_DATING_IMAGES.maserati;
    attachmentLabel = `${carName} · ${car.config.hp} KM`;
    if (isMaterial) {
      if (isLuxCar) {
        reaction = `O proszę, ${carName}! Od razu zrobiło się dużo ciekawiej. Kiedy podjedziesz po mnie pod blok?`;
        delta = { interest: 22, attraction: 18, sympathy: 10 };
      } else {
        reaction = `${carName} jest spoko na miasto, choć nie ukrywam, że mam słabość do BMW, Audi, Mercedesa albo Porsche.`;
        delta = { interest: 2 };
      }
    } else if (isCharFirst) {
      reaction = isLuxCar
        ? `Ładne auto (${carName}), ale mam nadzieję, że za kierownicą jedzie normalny, spokojny człowiek, nie samo ego.`
        : 'Fajne, normalne auto! Lubię takie podejście bez zadęcia — chętnie się przejadę na spokojną kawę.';
      delta = isLuxCar ? { interest: 2, sympathy: -2 } : { sympathy: 8, trust: 5, interest: 6 };
    } else if (isIndiff) {
      reaction = 'Samochód jak samochód, ważniejsze jak się rozmawia.';
      delta = { interest: 0 };
    } else {
      reaction = `Świetnie wygląda to ${carName}! Na pewno fajnie się prowadzi wieczorem.`;
      delta = { attraction: 7, interest: 6 };
    }
  } else if (shareKind === 'home') {
    if (!mat.hasOwnHome) return save;
    nextShownHome = mat.housingLabel;
    playerText = `Ogarniam już swoje własne mieszkanie: ${mat.housingLabel}. Bardzo lubię ten klimat.`;
    attachmentPhotoUrl = GENERATED_DATING_IMAGES.apartment;
    attachmentLabel = mat.housingLabel;
    if (isCharFirst) {
      reaction = 'Własny kąt to super sprawa i spokój. Kiedyś bardzo chętnie wpadnę na domową kolację i film.';
      delta = { trust: 8, sympathy: 7, interest: 7 };
    } else if (isMaterial) {
      reaction = 'Wygląda bardzo stylowo! Lubię ludzi, którzy mieszkają niezależnie i na poziomie.';
      delta = { interest: 12, attraction: 9 };
    } else {
      reaction = 'Super przestrzeń! Widać, że masz swoje niezależne miejsce.';
      delta = { trust: 6, interest: 6 };
    }
  } else {
    playerText = `Chciałem się pochwalić — odkładam na swoje cele (${formatPLN(mat.totalLiquidPln)}), mam już własne osiągnięcia i nie stoję w miejscu.`;
    attachmentLabel = 'Osiągnięcia życiowe';
    reaction = isMaterial
      ? 'Konkretne rezultaty zawsze dobrze brzmią.'
      : 'Fajnie słyszeć, że rozwijasz swoje życie krok po kroku!';
    delta = { sympathy: 5, interest: 5, trust: 4 };
  }

  const nextStats = applyStatDelta(match.stats, delta);
  const clueRes = maybeAdvanceClue(match, profile);
  const updated: DatingMatchRecord = {
    ...match,
    unread: false,
    conversationDeleted: false,
    stats: nextStats,
    discoveredIntentLevel: clueRes.level,
    discoveredIntentClues: clueRes.clues,
    npcFeelsTowardPlayer: computeNpcFeels(profile, nextStats, match.argumentActive),
    lastWealthShownPln: nextWealthShown,
    shownCarNames: nextShownCars,
    shownHomeName: nextShownHome,
    lastInteractionDate: save.currentDate,
    messages: [
      ...match.messages,
      {
        id: uid('dmsg_p'),
        sender: 'player',
        text: playerText,
        timeLabel,
        date: save.currentDate,
        attachmentPhotoUrl,
        attachmentLabel,
      },
      {
        id: uid('dmsg_g'),
        sender: 'girl',
        text: reaction,
        timeLabel,
        date: save.currentDate,
      },
    ],
  };

  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) => (m.profileId === profileId ? updated : m)),
    },
  };
}

export function exchangePhoneNumber(
  save: SaveGame,
  profileId: string
): { nextState: SaveGame; accepted: boolean; feedback: string } {
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!match || !profile || match.blocked) {
    return { nextState: save, accepted: false, feedback: 'Nie można teraz wymienić się numerem.' };
  }
  if (match.phoneNumberExchanged) {
    return { nextState: save, accepted: true, feedback: `Masz już numer: ${match.phoneNumber}` };
  }
  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const pSpec = getPersonalitySpec(profile.personalityType);
  const mat = evaluatePlayerMaterialShowcase(save);
  const hasLuxuryForGold =
    profile.personalityType === 'gold_digger' &&
    (Boolean(mat.bestCar?.isLuxuryBrand) || mat.totalLiquidPln >= (profile.luxuryUnlockMinWealthPln ?? 100000));
  const minSymp = Math.max(22, 48 + pSpec.numberTrustOffset - (hasLuxuryForGold ? 20 : 0));
  const minTrust = Math.max(20, 44 + pSpec.numberTrustOffset - (hasLuxuryForGold ? 18 : 0));
  const canExchange =
    match.datesCompleted >= 1 ||
    (match.stats.sympathy >= minSymp && match.stats.trust >= minTrust && !profile.trueIntentions.includes('not_interested'));

  if (!canExchange) {
    const refuseByPers: Partial<Record<DatingPersonalityTypeId, string>> = {
      shy: 'Przepraszam, trochę się jeszcze wstydzę... popiszmy chwilę dłużej i chętnie podam numer 🙈',
      gold_digger: 'Numer dostają tylko konkretni faceci z klasą i budżetem. Przekonaj mnie najpierw 💎',
      sarcastic: 'Serio już pytasz o numer? Najpierw zasłuż na taką przyjemność 😏',
      jealous: 'Podaję numer tylko wtedy, gdy wiem, że nie piszesz z połową aplikacji. Udowodnij to.',
    };
    const reply =
      (profile.personalityType && refuseByPers[profile.personalityType]) ||
      'Na spokojnie — napiszmy jeszcze trochę tutaj na Blisko.pl zanim wymienimy się numerami.';
    return {
      nextState: {
        ...save,
        datingPortal: {
          ...dp,
          matches: dp.matches.map((m) =>
            m.profileId === profileId
              ? {
                  ...m,
                  messages: [
                    ...m.messages,
                    { id: uid('dmsg_p'), sender: 'player', text: 'Czy dasz mi swój numer telefonu, żebyśmy mogli też rozmawiać i dzwonić?', timeLabel, date: save.currentDate },
                    { id: uid('dmsg_g'), sender: 'girl', text: reply, timeLabel, date: save.currentDate },
                  ],
                }
              : m
          ),
        },
      },
      accepted: false,
      feedback: `Najpierw zbuduj więcej zaufania (${pSpec.emoji} ${pSpec.label} wymaga min. ${minSymp} sympatii i ${minTrust} zaufania).`,
    };
  }

  const acceptByPers: Partial<Record<DatingPersonalityTypeId, string>> = {
    submissive: `Oczywiście, zapisz sobie mój numer: ${profile.phoneNumber}. Zadzwoń kiedy tylko będziesz mieć ochotę — dopasuję się 🌸`,
    laid_back: `No pewnie, łap: ${profile.phoneNumber}! Dzwoń, pisz, wpadaj na kawę 😎`,
    kind: `Bardzo chętnie! Mój numer to ${profile.phoneNumber}. Będzie mi bardzo miło usłyszeć Twój głos 💛`,
    jealous: `Masz mój numer: ${profile.phoneNumber} — ale dzwoń do mnie, nie do innych! 🔥`,
    gold_digger: `Masz szczęście — oto mój numer: ${profile.phoneNumber}. Zaskocz mnie zaproszeniem w dobre miejsce 💎`,
    shy: `No dobrze... trzymaj: ${profile.phoneNumber}. Trochę się stresuję przed pierwszą rozmową, ale bardzo chcę 🙈`,
    party: `Łap numer: ${profile.phoneNumber}! Jak będzie jakaś akcja wieczorem, od razu dzwoń 🎉`,
    romantic: `Z przyjemnością — ${profile.phoneNumber}. Nie mogę się doczekać naszej pierwszej rozmowy i randki 🌹`,
  };
  const acceptText =
    (profile.personalityType && acceptByPers[profile.personalityType]) ||
    `Jasne, zapisz mój numer: ${profile.phoneNumber}. Możesz śmiało dzwonić i pisać, albo umówmy się na randkę!`;

  const nextStats = applyStatDelta(match.stats, { trust: 8, sympathy: 6, interest: 8 });
  const notifs = pushDatingNotification(dp.notifications, {
    profileId: profile.id,
    profileName: profile.name,
    type: 'number_shared',
    title: `Nowy kontakt: ${profile.name}`,
    body: `${profile.name} podał/a swój numer (${profile.phoneNumber}). Możesz dzwonić, pisać SMS i umówić randkę!`,
    date: save.currentDate,
    timeLabel,
    unread: true,
  });

  return {
    nextState: {
      ...save,
      datingPortal: {
        ...dp,
        notifications: notifs,
        matches: dp.matches.map((m) =>
          m.profileId === profileId
            ? {
                ...m,
                phoneNumberExchanged: true,
                phoneNumber: profile.phoneNumber,
                stats: nextStats,
                messages: [
                  ...m.messages,
                  { id: uid('dmsg_p'), sender: 'player', text: 'Czy dasz mi swój numer telefonu?', timeLabel, date: save.currentDate },
                  {
                    id: uid('dmsg_g'),
                    sender: 'girl',
                    text: acceptText,
                    timeLabel,
                    date: save.currentDate,
                  },
                ],
              }
            : m
        ),
      },
    },
    accepted: true,
    feedback: `Wymieniono numery! ${profile.name} (${profile.phoneNumber}) jest już w Kontaktach — możesz dzwonić i umówić randkę!`,
  };
}

export function pickPreferredDateTypeForProfile(
  profile: DatingProfile,
  save: SaveGame
): DatingDateTypeId {
  const hasCar = (save.ownedCars || []).some((c) => !c.confiscatedByPolice);
  if (profile.personalityType === 'gold_digger') return hasCar ? 'car_ride' : 'dinner';
  if (profile.personalityType === 'romantic') return 'dinner';
  if (profile.personalityType === 'adventurous' || profile.personalityType === 'party') {
    return hasCar ? 'car_ride' : 'cinema';
  }
  if (profile.personalityType === 'calm' || profile.personalityType === 'shy') return 'coffee';
  if (profile.personalityType === 'kind' || profile.personalityType === 'traditional') return 'walk';
  if (profile.personalityType === 'laid_back') return 'coffee';
  return hasCar ? 'car_ride' : 'coffee';
}

function buildNpcDateInvite(
  profile: DatingProfile,
  dateType: DatingDateTypeId,
  date: string,
  timeLabel: string,
  channel: 'call' | 'sms' | 'blisko'
): DatingPendingDateInvite {
  const spec = DATING_DATE_SPECS.find((d) => d.id === dateType) || DATING_DATE_SPECS[0];
  const byChannel =
    channel === 'call'
      ? `Słuchaj, świetnie się rozmawia! Może wybierzemy się dzisiaj na: ${spec.label}?`
      : `Mam pomysł — wyskoczmy dzisiaj razem na: ${spec.label}! Co Ty na to?`;
  const byPers =
    profile.personalityType === 'submissive'
      ? `Jeśli masz ochotę, bardzo chętnie pójdę z Tobą na ${spec.label.toLowerCase()} — albo wybierz inne miejsce 🌸`
      : profile.personalityType === 'gold_digger'
        ? `Nie traćmy czasu na zwykłe pisanie — zabierz mnie na ${spec.label.toLowerCase()} 💎`
        : profile.personalityType === 'jealous'
          ? `Chcę mieć Cię dzisiaj tylko dla siebie! Idziemy na ${spec.label.toLowerCase()}? 🔥`
          : profile.personalityType === 'romantic'
            ? `Pomyślałam/em o romantycznym spotkaniu... może ${spec.label.toLowerCase()} tylko we dwoje? 🌹`
            : byChannel;
  return {
    id: uid('dinv'),
    initiator: 'npc',
    channel,
    dateType,
    message: byPers,
    createdDate: date,
    createdTimeLabel: timeLabel,
  };
}

export function proposeDateFromComms(
  save: SaveGame,
  profileId: string,
  dateType: DatingDateTypeId | 'npc_choice',
  channel: 'call' | 'sms' | 'blisko',
  initiator: 'player' | 'npc' = 'player'
): { nextState: SaveGame; accepted: boolean; summaryText: string; npcReply: string } {
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!match || !profile || match.blocked) {
    return {
      nextState: save,
      accepted: false,
      summaryText: 'Nie można teraz zaproponować randki.',
      npcReply: 'Nie można teraz porozmawiać.',
    };
  }
  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const resolvedType: DatingDateTypeId =
    dateType === 'npc_choice' ? pickPreferredDateTypeForProfile(profile, save) : dateType;
  const spec = DATING_DATE_SPECS.find((d) => d.id === resolvedType) || DATING_DATE_SPECS[0];

  if (initiator === 'npc' || dateType === 'npc_choice') {
    const invite = buildNpcDateInvite(profile, resolvedType, save.currentDate, timeLabel, channel);
    const updatedMatches = dp.matches.map((m) =>
      m.profileId === profileId
        ? {
            ...m,
            pendingDateInvite: invite,
            messages: [
              ...m.messages,
              ...(dateType === 'npc_choice'
                ? [
                    {
                      id: uid('dmsg_p'),
                      sender: 'player' as const,
                      text:
                        channel === 'call'
                          ? 'Zdecyduj gdzie pójdziemy na randkę — dopasuję się!'
                          : 'Zdecydujesz, gdzie idziemy na randkę?',
                      timeLabel,
                      date: save.currentDate,
                    },
                  ]
                : []),
              {
                id: uid('dmsg_g'),
                sender: 'girl' as const,
                text: invite.message,
                timeLabel,
                date: save.currentDate,
              },
            ],
          }
        : m
    );
    const notifs = pushDatingNotification(dp.notifications, {
      profileId: profile.id,
      profileName: profile.name,
      type: 'date_invite',
      title: `Zaproszenie na randkę od: ${profile.name}`,
      body: `${profile.name} proponuje: ${spec.label}.`,
      date: save.currentDate,
      timeLabel,
      unread: true,
    });
    return {
      nextState: {
        ...save,
        datingPortal: { ...dp, matches: updatedMatches, notifications: notifs },
      },
      accepted: true,
      summaryText: `${profile.name} zaproponował/a randkę: ${spec.label}!`,
      npcReply: invite.message,
    };
  }

  // Player invites directly -> execute goOnDatingDate
  const res = goOnDatingDate(save, profileId, resolvedType);
  return {
    nextState: res.nextState,
    accepted: res.success,
    summaryText: res.summaryText,
    npcReply: res.success
      ? `Zgadzam się! Randka (${spec.label}) była świetna — koniecznie to powtórzmy!`
      : res.summaryText,
  };
}

export function respondToDateInvite(
  save: SaveGame,
  profileId: string,
  accept: boolean
): { nextState: SaveGame; success: boolean; summaryText: string } {
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!match || !profile || !match.pendingDateInvite) {
    return { nextState: save, success: false, summaryText: 'Brak aktywnego zaproszenia na randkę.' };
  }
  const invite = match.pendingDateInvite;
  const timeLabel = formatGameTime(save.currentTimeMinutes);

  if (!accept) {
    const declineText =
      profile.personalityType === 'jealous'
        ? 'Aha, nie masz dla mnie czasu? Ciekawe z kim wolisz się spotkać...'
        : profile.personalityType === 'submissive'
          ? 'Rozumiem... nie ma problemu, poczekam aż będziesz mieć czas 🌸'
          : 'Okej, innym razem! Daj znać kiedy znajdziesz chwilę.';
    const statDelta: Partial<DatingRelationshipStats> =
      profile.personalityType === 'jealous'
        ? { jealousy: 12, sympathy: -6, interest: -4 }
        : { sympathy: -2 };
    return {
      nextState: {
        ...save,
        datingPortal: {
          ...dp,
          matches: dp.matches.map((m) =>
            m.profileId === profileId
              ? {
                  ...m,
                  pendingDateInvite: null,
                  stats: applyStatDelta(m.stats, statDelta),
                  messages: [
                    ...m.messages,
                    { id: uid('dmsg_p'), sender: 'player', text: 'Tym razem nie dam rady się spotkać, przepraszam.', timeLabel, date: save.currentDate },
                    { id: uid('dmsg_g'), sender: 'girl', text: declineText, timeLabel, date: save.currentDate },
                  ],
                }
              : m
          ),
        },
      },
      success: true,
      summaryText: `Odrzuciłeś zaproszenie od ${profile.name}.`,
    };
  }

  const clearedDp: SaveGame = {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) =>
        m.profileId === profileId ? { ...m, pendingDateInvite: null } : m
      ),
    },
  };
  return goOnDatingDate(clearedDp, profileId, invite.dateType);
}

export function blockOrUnblockMatch(save: SaveGame, profileId: string, blocked: boolean): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) =>
        m.profileId === profileId ? { ...m, blocked, unread: false, pendingReply: null } : m
      ),
    },
  };
}

export function deleteDatingConversation(save: SaveGame, profileId: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) =>
        m.profileId === profileId
          ? { ...m, messages: [], conversationDeleted: true, unread: false, pendingReply: null }
          : m
      ),
    },
  };
}

// ============================================================================
// DATES, RELATIONSHIP PROGRESSION & BREAKUPS
// ============================================================================

export function goOnDatingDate(
  save: SaveGame,
  profileId: string,
  dateType: DatingDateTypeId,
  carId?: string
): { nextState: SaveGame; success: boolean; summaryText: string } {
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  const spec = DATING_DATE_SPECS.find((d) => d.id === dateType);
  if (!match || !profile || !spec) {
    return { nextState: save, success: false, summaryText: 'Nie znaleziono dopasowania.' };
  }
  if (match.blocked) {
    return { nextState: save, success: false, summaryText: 'Ta osoba jest zablokowana.' };
  }
  if (match.argumentActive) {
    return { nextState: save, success: false, summaryText: `${profile.name} odmawia spotkania, dopóki nie wyjaśnicie kłótni.` };
  }

  // Check car requirement for car_ride
  const ownedCars = (save.ownedCars || []).filter((c) => !c.confiscatedByPolice);
  const selectedCar = spec.requiresCar
    ? ownedCars.find((c) => !carId || c.id === carId) || ownedCars[0]
    : null;
  if (spec.requiresCar && !selectedCar) {
    return { nextState: save, success: false, summaryText: 'Nie masz obecnie sprawnego samochodu na przejażdżkę.' };
  }

  // Refusal check if NPC is totally uninterested
  if (profile.trueIntentions.includes('not_interested') && match.stats.interest < 42) {
    const timeLabel = formatGameTime(save.currentTimeMinutes);
    return {
      nextState: {
        ...save,
        datingPortal: {
          ...dp,
          matches: dp.matches.map((m) =>
            m.profileId === profileId
              ? {
                  ...m,
                  messages: [
                    ...m.messages,
                    {
                      id: uid('dmsg_g'),
                      sender: 'girl',
                      text: `Przepraszam, ale na ten moment nie mam ochoty na spotkanie (${spec.label.toLowerCase()}).`,
                      timeLabel,
                      date: save.currentDate,
                    },
                  ],
                }
              : m
          ),
        },
      },
      success: false,
      summaryText: `${profile.name} odmówił/a spotkania — najpierw spróbuj zmienić jej/jego nastawienie.`,
    };
  }

  // Cost check
  if (spec.costPln > 0) {
    if ((save.balance || 0) < spec.costPln && (save.cashBalance || 0) < spec.costPln) {
      return {
        nextState: save,
        success: false,
        summaryText: `Brakuje środków na spotkanie (${formatPLN(spec.costPln)}).`,
      };
    }
  }

  const paidWithBank = (save.balance || 0) >= spec.costPln;
  const isLuxCar = selectedCar
    ? LUXURY_BRANDS.some((b) => selectedCar.config.brand.toLowerCase().includes(b.toLowerCase())) ||
      (selectedCar.purchasePrice || selectedCar.currentValue || 0) >= 130000
    : false;
  const isMaterialNpc = profile.wealthPreference === 'luxury_seeker' || profile.wealthPreference === 'status_curious';

  let delta: Partial<DatingRelationshipStats> = {
    sympathy: dateType === 'walk' || dateType === 'coffee' ? 11 : 10,
    trust: dateType === 'walk' || dateType === 'coffee' ? 10 : 8,
    attraction: dateType === 'dinner' || dateType === 'car_ride' ? 12 : 7,
    interest: 11,
    commitment: dateType === 'dinner' ? 8 : 5,
    attachment: 9,
  };
  if (dateType === 'car_ride' && isMaterialNpc) {
    delta.attraction = isLuxCar ? 20 : 2;
    delta.interest = isLuxCar ? 20 : 1;
  }

  const nextStats = applyStatDelta(match.stats, delta);
  const clueRes = maybeAdvanceClue(match, profile);
  const nextDatesCompleted = match.datesCompleted + 1;
  const nextStage: DatingRelationshipStage =
    match.stage === 'talking' || match.stage === 'acquaintance' || match.stage === 'none'
      ? 'dating'
      : match.stage;

  const carLabel = selectedCar ? `${selectedCar.config.brand} ${selectedCar.config.modelName}` : '';
  const summaryText =
    dateType === 'car_ride'
      ? `Wieczorna przejażdżka autem (${carLabel}) z ${profile.name} udała się znakomicie! ${
          isMaterialNpc && isLuxCar ? 'Luksusowe auto zrobiło ogromne wrażenie.' : 'Dobra muzyka i rozmowa w trasie.'
        }`
      : `Spotkanie (${spec.label}) z ${profile.name} minęło w świetnej atmosferze (+sympatia, +zaufanie, +atrakcyjność).`;

  const timeLabel = formatGameTime(save.currentTimeMinutes);
  const nextTime = (save.currentTimeMinutes + spec.durationMinutes) % 1440;

  // Jealousy trigger if actively dating 2+ other people
  const otherActiveDates = dp.matches.filter(
    (m) => m.profileId !== profileId && !m.blocked && (m.stage === 'dating' || m.stage === 'relationship' || m.stage === 'engaged')
  );
  let nextMatches = dp.matches.map((m) =>
    m.profileId === profileId
      ? {
          ...m,
          unread: false,
          datesCompleted: nextDatesCompleted,
          lastDateType: dateType,
          stage: nextStage,
          stats: nextStats,
          discoveredIntentLevel: clueRes.level,
          discoveredIntentClues: clueRes.clues,
          npcFeelsTowardPlayer: computeNpcFeels(profile, nextStats, m.argumentActive),
          lastInteractionDate: save.currentDate,
          playerPerspective: {
            ...m.playerPerspective,
            playerAttraction: clamp(m.playerPerspective.playerAttraction + 5, 0, 100),
            playerSympathy: clamp(m.playerPerspective.playerSympathy + 6, 0, 100),
            playerInfatuation: clamp(m.playerPerspective.playerInfatuation + 6, 0, 100),
            characterMatch: clamp(m.playerPerspective.characterMatch + 4, 0, 100),
          },
          messages: [
            ...m.messages,
            {
              id: uid('dmsg_sys'),
              sender: 'system' as const,
              text: `📅 Odbyto randkę: ${spec.label}${carLabel ? ` (${carLabel})` : ''}.`,
              timeLabel,
              date: save.currentDate,
            },
            {
              id: uid('dmsg_g'),
              sender: 'girl' as const,
              text: `Dzięki za ${spec.label.toLowerCase()}! Bardzo dobrze spędziłam/em z Tobą ten czas.`,
              timeLabel: formatGameTime(nextTime),
              date: save.currentDate,
            },
          ],
        }
      : m
  );

  let nextNotifs = dp.notifications;
  if (otherActiveDates.length > 0 && Math.random() < 0.45) {
    const jealousMatch = otherActiveDates[0];
    const jealousNpc = getDatingProfileById(jealousMatch.profileId, dp.extraSeed);
    if (jealousNpc) {
      const raisedJealousy = applyStatDelta(jealousMatch.stats, { jealousy: 18, trust: -8 });
      const triggerArg = raisedJealousy.jealousy >= 55;
      nextMatches = nextMatches.map((m) =>
        m.profileId === jealousMatch.profileId
          ? {
              ...m,
              unread: true,
              stats: raisedJealousy,
              argumentActive: triggerArg ? true : m.argumentActive,
              argumentReason: triggerArg ? 'Zazdrość o Twoje spotkania z innymi osobami na mieście.' : m.argumentReason,
              messages: [
                ...m.messages,
                {
                  id: uid('dmsg_jeal'),
                  sender: 'girl',
                  text: triggerArg
                    ? 'Widziano Cię dzisiaj na mieście z kimś innym. Serio grasz na dwa fronty?'
                    : 'Trochę zniknąłeś dzisiaj... mam nadzieję, że nie spotykasz się z kimś na boku.',
                  timeLabel: formatGameTime(nextTime),
                  date: save.currentDate,
                },
              ],
            }
          : m
      );
      nextNotifs = pushDatingNotification(
        nextNotifs,
        {
          profileId: jealousNpc.id,
          profileName: jealousNpc.name,
          type: triggerArg ? 'argument' : 'jealousy',
          title: triggerArg ? `Kłótnia przez zazdrość: ${jealousNpc.name}` : `Zazdrość: ${jealousNpc.name}`,
          body: `${jealousNpc.name} podejrzewa, że spotykasz się z kilkoma osobami naraz.`,
          date: save.currentDate,
          timeLabel: formatGameTime(nextTime),
          unread: true,
        },
        dp.settings.notifyJealousy
      );
    }
  }

  return {
    nextState: {
      ...save,
      balance: paidWithBank ? Math.max(0, (save.balance || 0) - spec.costPln) : save.balance,
      cashBalance: !paidWithBank ? Math.max(0, (save.cashBalance || 0) - spec.costPln) : save.cashBalance,
      currentTimeMinutes: nextTime,
      happiness: clamp((save.happiness ?? 60) + 6, 0, 100),
      stress: clamp((save.stress ?? 20) - 8, 0, 100),
      datingPortal: {
        ...dp,
        matches: nextMatches,
        notifications: nextNotifs,
      },
    },
    success: true,
    summaryText,
  };
}

export function proposeRelationshipStage(
  save: SaveGame,
  profileId: string,
  target: 'relationship' | 'engaged' | 'cohabiting' | 'breakup'
): { nextState: SaveGame; accepted: boolean; feedback: string } {
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!match || !profile) return { nextState: save, accepted: false, feedback: 'Brak profilu.' };
  const timeLabel = formatGameTime(save.currentTimeMinutes);

  if (target === 'breakup') {
    const nextStats = applyStatDelta(match.stats, { commitment: -60, attachment: -35, sympathy: -25 });
    const notifs = pushDatingNotification(dp.notifications, {
      profileId: profile.id,
      profileName: profile.name,
      type: 'breakup',
      title: `Rozstanie z ${profile.name}`,
      body: 'Relacja została zakończona.',
      date: save.currentDate,
      timeLabel,
      unread: false,
    });
    const reclaimedSave = reclaimUnapprovedPartnerAssets(save, profileId);
    return {
      nextState: {
        ...reclaimedSave,
        datingPortal: {
          ...dp,
          activeHomeVisit: dp.activeHomeVisit?.profileId === profileId ? null : dp.activeHomeVisit,
          activeCompanion: dp.activeCompanion?.profileId === profileId ? null : dp.activeCompanion,
          notifications: notifs,
          matches: dp.matches.map((m) =>
            m.profileId === profileId
              ? {
                  ...m,
                  stage: 'broken_up',
                  cohabitingPropertyId: null,
                  sharedAssetsTransferred: false,
                  stats: nextStats,
                  messages: [
                    ...m.messages,
                    { id: uid('dmsg_sys'), sender: 'system', text: '💔 Zakończono relację.', timeLabel, date: save.currentDate },
                  ],
                }
              : m
          ),
        },
      },
      accepted: true,
      feedback: `Zakończyłeś relację z ${profile.name}.`,
    };
  }

  if (match.argumentActive) {
    return { nextState: save, accepted: false, feedback: 'Najpierw załagodź aktywną kłótnię w czacie.' };
  }

  if (target === 'relationship') {
    if (profile.trueIntentions.includes('casual') && match.stats.attachment < 72) {
      return {
        nextState: save,
        accepted: false,
        feedback: `${profile.name} woli na razie luźną relację bez etykiet (spróbuj zbudować silniejsze przywiązanie).`,
      };
    }
    if (match.datesCompleted < 1 || match.stats.sympathy < 58 || match.stats.trust < 52) {
      return {
        nextState: save,
        accepted: false,
        feedback: 'Potrzebujesz min. 1 randki, 58 sympatii i 52 zaufania, aby przejść w stały związek.',
      };
    }
    const nextStats = applyStatDelta(match.stats, { commitment: 25, attachment: 15, trust: 10 });
    return {
      nextState: {
        ...save,
        happiness: clamp((save.happiness ?? 60) + 10, 0, 100),
        datingPortal: {
          ...dp,
          matches: dp.matches.map((m) =>
            m.profileId === profileId
              ? {
                  ...m,
                  stage: 'relationship',
                  stats: nextStats,
                  messages: [
                    ...m.messages,
                    { id: uid('dmsg_sys'), sender: 'system', text: '❤️ Jesteście teraz w oficjalnym związku!', timeLabel, date: save.currentDate },
                    { id: uid('dmsg_g'), sender: 'girl', text: 'Tak! Bardzo chcę być z Tobą w prawdziwym związku.', timeLabel, date: save.currentDate },
                  ],
                }
              : m
          ),
        },
      },
      accepted: true,
      feedback: `Gratulacje! Ty i ${profile.name} jesteście teraz w związku.`,
    };
  }

  if (target === 'engaged') {
    if (match.stage !== 'relationship' && match.stage !== 'cohabiting') {
      return { nextState: save, accepted: false, feedback: 'Najpierw musicie być w stałym związku.' };
    }
    if (match.stats.commitment < 72 || match.stats.trust < 72 || match.stats.attachment < 68) {
      return { nextState: save, accepted: false, feedback: 'Do zaręczyn potrzeba min. 72 zaangażowania, 72 zaufania i 68 przywiązania.' };
    }
    const nextStats = applyStatDelta(match.stats, { commitment: 22, attachment: 15 });
    return {
      nextState: {
        ...save,
        happiness: clamp((save.happiness ?? 60) + 15, 0, 100),
        datingPortal: {
          ...dp,
          matches: dp.matches.map((m) =>
            m.profileId === profileId
              ? {
                  ...m,
                  stage: 'engaged',
                  stats: nextStats,
                  messages: [
                    ...m.messages,
                    { id: uid('dmsg_sys'), sender: 'system', text: '💍 Zaręczyny przyjęte!', timeLabel, date: save.currentDate },
                    { id: uid('dmsg_g'), sender: 'girl', text: 'Oczywiście, że tak! To najpiękniejszy moment.', timeLabel, date: save.currentDate },
                  ],
                }
              : m
          ),
        },
      },
      accepted: true,
      feedback: `Zaręczyny z ${profile.name} zostały przyjęte!`,
    };
  }

  // cohabiting
  const homeCheck = canInviteHome(save);
  if (!homeCheck.allowed) {
    return { nextState: save, accepted: false, feedback: homeCheck.reason };
  }
  if (match.stage !== 'relationship' && match.stage !== 'engaged') {
    return { nextState: save, accepted: false, feedback: 'Wspólne zamieszkanie wymaga bycia w stałym związku lub zaręczynach.' };
  }
  if (match.stats.trust < 70 || match.stats.attachment < 65) {
    return { nextState: save, accepted: false, feedback: 'Potrzebujesz min. 70 zaufania i 65 przywiązania.' };
  }
  const housing = getAdulthoodHousingState(save);
  const propId = housing.activeRentalPropertyId || save.realEstate?.propertyId || 'home';
  const nextStats = applyStatDelta(match.stats, { commitment: 18, attachment: 18, trust: 10 });
  const baseSave: SaveGame = {
    ...save,
    datingPortal: {
      ...dp,
      matches: dp.matches.map((m) =>
        m.profileId === profileId
          ? {
              ...m,
              stage: 'cohabiting',
              cohabitingPropertyId: propId,
              sharedAssetsTransferred: true,
              stats: nextStats,
              messages: [
                ...m.messages,
                { id: uid('dmsg_sys'), sender: 'system', text: `🏠 Zamieszkaliście razem na stałe (${housing.currentAddress})!`, timeLabel, date: save.currentDate },
                { id: uid('dmsg_g'), sender: 'girl', text: 'Pakuję swoje rzeczy — od dziś dzielimy wspólny dom i majątek!', timeLabel, date: save.currentDate },
              ],
            }
          : m
      ),
    },
  };
  const transfer = transferPartnerAssetsToPlayer(baseSave, profile);
  return {
    nextState: transfer.nextState,
    accepted: true,
    feedback: `${profile.name} zamieszkał/a z Tobą na stałe pod adresem: ${housing.currentAddress}. ${transfer.summary}`,
  };
}

// ============================================================================
// HOME INVITATIONS & ANIMATED INTIMATE / ROMANTIC / COZY INTERACTIONS
// ============================================================================

export function canInviteHome(save: SaveGame): { allowed: boolean; reason: string; addressLabel: string } {
  const playerAge = getExactAge(save.birthDate, save.currentDate).years;
  const housing = getAdulthoodHousingState(save);
  if (playerAge < 18) {
    return {
      allowed: false,
      reason: 'Zapraszanie partnera do własnego domu dostępne jest po ukończeniu 18 lat i wyprowadzce.',
      addressLabel: housing.currentAddress,
    };
  }
  if (housing.livingStatus === 'parents') {
    return {
      allowed: false,
      reason: 'Mieszkasz z rodzicami — wynajmij lub kup własne mieszkanie w Domy.pl, aby zapraszać do siebie.',
      addressLabel: housing.currentAddress,
    };
  }
  if (housing.livingStatus === 'homeless') {
    return {
      allowed: false,
      reason: 'Nie masz obecnie mieszkania ani domu — najpierw wynajmij lub kup lokal.',
      addressLabel: housing.currentAddress,
    };
  }
  return {
    allowed: true,
    reason: 'Możesz zaprosić drugą osobę do swojego mieszkania.',
    addressLabel: housing.currentAddress,
  };
}

export function startHomeVisit(
  save: SaveGame,
  profileId: string
): { nextState: SaveGame; started: boolean; feedback: string } {
  const homeCheck = canInviteHome(save);
  if (!homeCheck.allowed) {
    return { nextState: save, started: false, feedback: homeCheck.reason };
  }
  const dp = ensureDatingPortalState(save);
  const match = dp.matches.find((m) => m.profileId === profileId);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!match || !profile) return { nextState: save, started: false, feedback: 'Nie znaleziono kontaktu.' };
  if (match.blocked || match.argumentActive) {
    return { nextState: save, started: false, feedback: `${profile.name} nie przyjdzie teraz do Ciebie przez blokadę lub kłótnię.` };
  }
  const ready =
    match.stage === 'dating' ||
    match.stage === 'relationship' ||
    match.stage === 'engaged' ||
    match.stage === 'cohabiting' ||
    (match.stats.trust >= 46 && match.stats.attraction >= 48);

  if (!ready) {
    return {
      nextState: save,
      started: false,
      feedback: `${profile.name} jeszcze nie ufa Ci na tyle, by przyjść do domu. Umówcie się najpierw na randkę lub porozmawiajcie dłużej.`,
    };
  }

  const visit: DatingHomeVisitState = {
    active: true,
    profileId,
    startedDate: save.currentDate,
    currentRoom: 'salon',
    currentActivityLabel: 'Rozgościła się w salonie',
    partnerMood: clamp(Math.round((match.stats.sympathy + match.stats.attraction) / 2), 45, 95),
    consentWarmth: clamp(Math.round((match.stats.trust + match.stats.attachment) / 2), 35, 95),
    lastReactionText: `${profile.name} rozgląda się po Twoim mieszkaniu z uśmiechem: „Bardzo przytulnie tu u Ciebie!”`,
    lastReactionAccepted: true,
    animationToken: 1,
    activityHistory: ['Powitanie w przedpokoju i wejście do salonu'],
  };

  return {
    nextState: {
      ...save,
      datingPortal: {
        ...dp,
        activeHomeVisit: visit,
      },
    },
    started: true,
    feedback: `${profile.name} jest już u Ciebie w domu!`,
  };
}

export interface HomeActionSpec {
  id: DatingHomeActionId;
  label: string;
  room: DatingHomeRoomId;
  durationMinutes: number;
  description: string;
  requiresAdultConsent?: boolean;
}

export const DATING_HOME_ACTION_SPECS: readonly HomeActionSpec[] = [
  {
    id: 'hold_hands',
    label: 'Złapmy się za rękę',
    room: 'salon',
    durationMinutes: 10,
    description: 'Usiądźcie blisko obok siebie i trzymajcie się za ręce.',
  },
  {
    id: 'watch_tv',
    label: 'Wspólny film i telewizja',
    room: 'salon',
    durationMinutes: 60,
    description: 'Usiądźcie na kanapie pod kocem i obejrzyjcie razem film.',
  },
  {
    id: 'sofa_talk',
    label: 'Bliska rozmowa na kanapie',
    room: 'salon',
    durationMinutes: 35,
    description: 'Spokojna, szczera rozmowa o emocjach, planach i życiu.',
  },
  {
    id: 'cook_eat',
    label: 'Wspólne gotowanie i jedzenie',
    room: 'kuchnia',
    durationMinutes: 50,
    description: 'Przygotujcie razem ciepłą kolację w kuchni.',
  },
  {
    id: 'hug_kiss',
    label: 'Przytulanie i całowanie',
    room: 'salon',
    durationMinutes: 20,
    description: 'Ciepłe objęcia i czuły pocałunek na kanapie.',
  },
  {
    id: 'massage_romance',
    label: 'Masaż i romantyczny wieczór',
    room: 'sypialnia',
    durationMinutes: 40,
    description: 'Relaksujący masaż ramion, świece i romantyczny nastrój.',
  },
  {
    id: 'sleep_together',
    label: 'Wspólne zasypianie w sypialni',
    room: 'sypialnia',
    durationMinutes: 180,
    description: 'Wtuleni zaśniecie obok siebie w łóżku — regeneruje Wypoczęcie i Energię.',
  },
  {
    id: 'seductive_tease',
    label: 'Kuszący flirt i bliskość na kanapie',
    room: 'salon',
    durationMinutes: 15,
    description: 'Gorące spojrzenia, szept i zmysłowe zbliżenie poprawiające namiętność.',
  },
  {
    id: 'intense_arousal_home',
    label: 'Długie i mocne podniecenie 🔥',
    room: 'sypialnia',
    durationMinutes: 15,
    description: 'Długa, intensywna gra zmysłów i głęboka reakcja ciała oraz emocji.',
  },
  {
    id: 'adult_intimacy',
    label: 'Dobrowolne intymne zbliżenie (18+)',
    room: 'sypialnia',
    durationMinutes: 55,
    description: 'Bliskość między dorosłymi postaciami za obopólną zgodą i w zaufaniu.',
    requiresAdultConsent: true,
  },
] as const;

export function performHomeInteraction(
  save: SaveGame,
  actionId: DatingHomeActionId
): { nextState: SaveGame; accepted: boolean; reactionText: string } {
  const dp = ensureDatingPortalState(save);
  const visit = dp.activeHomeVisit;
  const spec = DATING_HOME_ACTION_SPECS.find((a) => a.id === actionId);
  if (!visit || !visit.active || !spec) {
    return { nextState: save, accepted: false, reactionText: 'Brak aktywnej wizyty w domu.' };
  }
  const match = dp.matches.find((m) => m.profileId === visit.profileId);
  const profile = getDatingProfileById(visit.profileId, dp.extraSeed);
  if (!match || !profile) {
    return { nextState: save, accepted: false, reactionText: 'Brak danych partnera.' };
  }

  const playerAge = getExactAge(save.birthDate, save.currentDate).years;
  if (spec.requiresAdultConsent && (playerAge < 18 || profile.age < 18)) {
    const msg = 'Interakcja dostępna wyłącznie dla pełnoletnich postaci (18+).';
    return { nextState: save, accepted: false, reactionText: msg };
  }

  // Consent / emotional readiness checks
  let accepted = true;
  let refusalText = '';

  if (actionId === 'hug_kiss' && visit.consentWarmth < 40 && match.stats.attraction < 45) {
    accepted = false;
    refusalText = `${profile.name} delikatnie odsuwa dłoń: „Na razie zostańmy przy rozmowie, potrzebuję jeszcze chwili.”`;
  } else if (actionId === 'massage_romance' && visit.consentWarmth < 52) {
    accepted = false;
    refusalText = `${profile.name} uśmiecha się niepewnie: „Może najpierw obejrzyjmy film albo zjedzmy coś razem.”`;
  } else if (actionId === 'sleep_together' && match.stats.trust < 50) {
    accepted = false;
    refusalText = `${profile.name}: „Fajnie u Ciebie, ale jeszcze nie jestem gotowa/y tu nocować.”`;
  } else if (
    actionId === 'adult_intimacy' &&
    (visit.consentWarmth < 64 || match.stats.trust < 58 || match.stats.attraction < 60 || visit.partnerMood < 58)
  ) {
    accepted = false;
    refusalText = `${profile.name} szczerze zatrzymuje ten moment: „Lubię Cię, ale na tak bliskie zbliżenie musimy mieć więcej zaufania i nastroju.”`;
  }

  if (!accepted) {
    const nextStats = applyStatDelta(match.stats, { trust: -3, interest: -2 });
    const nextVisit: DatingHomeVisitState = {
      ...visit,
      currentRoom: spec.room,
      lastReactionText: refusalText,
      lastReactionAccepted: false,
      partnerMood: clamp(visit.partnerMood - 5, 0, 100),
      animationToken: visit.animationToken + 1,
      activityHistory: [`Odmowa: ${spec.label}`, ...visit.activityHistory].slice(0, 8),
    };
    return {
      nextState: {
        ...save,
        datingPortal: {
          ...dp,
          activeHomeVisit: nextVisit,
          matches: dp.matches.map((m) =>
            m.profileId === visit.profileId ? { ...m, stats: nextStats } : m
          ),
        },
      },
      accepted: false,
      reactionText: refusalText,
    };
  }

  let reactionText = '';
  let statDelta: Partial<DatingRelationshipStats> = {};
  let moodGain = 8;
  let warmthGain = 10;
  let energyDelta = 0;
  let restDelta = 0;
  let stressDelta = -6;
  let happyDelta = 5;

  switch (actionId) {
    case 'hold_hands':
      reactionText = `${profile.name} z uśmiechem splata swoje palce z Twoimi — zrobiło się naprawdę ciepło i spokojnie.`;
      statDelta = { sympathy: 6, trust: 5, attachment: 7, attraction: 4 };
      warmthGain = 10;
      moodGain = 7;
      break;
    case 'watch_tv':
      reactionText = `Obejrzeliście razem świetny film na kanapie — ${profile.name} opiera głowę o Twoje ramię.`;
      statDelta = { sympathy: 7, trust: 5, attachment: 6 };
      break;
    case 'sofa_talk':
      reactionText = `Długa rozmowa na kanapie bardzo Was zbliżyła. Dowiedziałeś się więcej o tym, co czuje ${profile.name}.`;
      statDelta = { trust: 10, sympathy: 8, attachment: 7 };
      break;
    case 'cook_eat':
      reactionText = `Wspólne gotowanie w kuchni skończyło się śmiechem i pyszną kolacją dla dwojga!`;
      statDelta = { sympathy: 9, trust: 7, interest: 6 };
      energyDelta = 12;
      break;
    case 'hug_kiss':
      reactionText = `${profile.name} zamyka oczy i odwzajemnia czuły pocałunek oraz ciepłe przytulenie.`;
      statDelta = { attraction: 11, attachment: 9, sympathy: 6 };
      warmthGain = 14;
      break;
    case 'massage_romance':
      reactionText = `Świece, cicha muzyka i delikatny masaż rozluźniły cały napięty dzień — atmosfera jest wyjątkowo bliska.`;
      statDelta = { attraction: 12, trust: 8, attachment: 10 };
      warmthGain = 16;
      stressDelta = -12;
      happyDelta = 8;
      break;
    case 'sleep_together':
      reactionText = `Zasnęliście wtuleni obok siebie w spokojnej sypialni — budzicie się wypoczęci i pełni ciepła.`;
      statDelta = { attachment: 14, trust: 12, commitment: 8 };
      restDelta = 28;
      energyDelta = 22;
      stressDelta = -14;
      happyDelta = 9;
      break;
    case 'seductive_tease':
      reactionText = `${profile.name} przysuwa się bardzo blisko, patrzy Ci prosto w oczy i szepcze z uśmiechem: „Nie masz pojęcia, jak na mnie działasz…” 🔥`;
      statDelta = { attraction: 14, interest: 8, attachment: 6 };
      warmthGain = 14;
      stressDelta = -11;
      happyDelta = 9;
      break;
    case 'intense_arousal_home':
      reactionText =
        profile.gender === 'man'
          ? `${profile.name} oddycha ciężko i mówi: „Czuję ogromne motylki w brzuchu i aż dreszcze w całym ciele… to jest tak przyjemne uczucie! 🔥❤️‍🔥”`
          : `${profile.name} patrzy na Ciebie rozpalonym wzrokiem i szepcze: „Zrobiło mi się aż mokro w majtkach… czuję motylki w brzuchu, ale to jest niesamowicie przyjemne uczucie! 💦🔥”`;
      statDelta = { attraction: 16, attachment: 13, interest: 10 };
      warmthGain = 18;
      moodGain = 14;
      stressDelta = -18;
      happyDelta = 15;
      break;
    case 'adult_intimacy':
      reactionText = `Pełne zaufania, obopólne i czułe zbliżenie w sypialni pogłębiło Waszą więź jak nigdy wcześniej.`;
      statDelta = { attraction: 16, attachment: 16, trust: 10, commitment: 7 };
      stressDelta = -18;
      happyDelta = 12;
      break;
  }

  const nextStats = applyStatDelta(match.stats, statDelta);
  const clueRes = actionId === 'sofa_talk' ? maybeAdvanceClue(match, profile) : { level: match.discoveredIntentLevel, clues: match.discoveredIntentClues };
  const nextTime = (save.currentTimeMinutes + spec.durationMinutes) % 1440;

  const nextVisit: DatingHomeVisitState = {
    ...visit,
    currentRoom: spec.room,
    currentActivityLabel: spec.label,
    partnerMood: clamp(visit.partnerMood + moodGain, 0, 100),
    consentWarmth: clamp(visit.consentWarmth + warmthGain, 0, 100),
    lastReactionText: reactionText,
    lastReactionAccepted: true,
    animationToken: visit.animationToken + 1,
    activityHistory: [spec.label, ...visit.activityHistory].slice(0, 8),
  };

  const arousalBoost =
    actionId === 'intense_arousal_home'
      ? 55
      : actionId === 'adult_intimacy'
        ? 38
        : actionId === 'seductive_tease'
          ? 28
          : actionId === 'massage_romance'
            ? 18
            : actionId === 'hug_kiss'
              ? 12
              : 0;

  return {
    nextState: {
      ...save,
      currentTimeMinutes: nextTime,
      energy: clamp((save.energy ?? 80) + energyDelta, 0, 100),
      restLevel: clamp((save.restLevel ?? 80) + restDelta, 0, 100),
      stress: clamp((save.stress ?? 20) + stressDelta, 0, 100),
      happiness: clamp((save.happiness ?? 60) + happyDelta, 0, 100),
      arousalLevel: clamp((save.arousalLevel ?? 0) + arousalBoost, 0, 100),
      datingPortal: {
        ...dp,
        activeHomeVisit: nextVisit,
        matches: dp.matches.map((m) =>
          m.profileId === visit.profileId
            ? {
                ...m,
                stats: nextStats,
                discoveredIntentLevel: clueRes.level,
                discoveredIntentClues: clueRes.clues,
                npcFeelsTowardPlayer: computeNpcFeels(profile, nextStats, m.argumentActive),
                playerPerspective: {
                  ...m.playerPerspective,
                  playerAttraction: clamp(m.playerPerspective.playerAttraction + 5, 0, 100),
                  playerInfatuation: clamp(m.playerPerspective.playerInfatuation + 6, 0, 100),
                },
              }
            : m
        ),
      },
    },
    accepted: true,
    reactionText,
  };
}

export function endHomeVisit(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  if (!dp.activeHomeVisit) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      activeHomeVisit: null,
    },
  };
}

// ============================================================================
// CLOCK SIMULATION: DELAYED REPLIES, AUTONOMOUS LIKES & NPC INITIATIVE
// ============================================================================

export function tickDatingSimulation(save: SaveGame, minutesPassed = 1): SaveGame {
  const rawDp = save.datingPortal;
  if (!rawDp || !rawDp.playerProfile?.isActive) return save;
  const dp = ensureDatingPortalState(save);
  if (minutesPassed <= 0) return save;

  const curTime = save.currentTimeMinutes;
  const curDate = save.currentDate;
  const stamp = `${curDate}_${curTime}`;
  if (dp.lastSimMinuteStamp === stamp) return save;

  let changed = false;
  let nextNotifs = dp.notifications;
  const catalog = getDatingCatalog(dp.extraSeed);

  // 1. Deliver delayed NPC replies when clock passes dueMinute or date moved forward
  const nextMatches = dp.matches.map((m) => {
    if (!m.pendingReply || m.blocked) return m;
    const isPastDate = curDate > m.pendingReply.dueDate;
    const isDueToday = curDate === m.pendingReply.dueDate && curTime >= m.pendingReply.dueMinute;
    if (!isPastDate && !isDueToday) return m;

    changed = true;
    const profile = catalog.find((p) => p.id === m.profileId);
    const pending = m.pendingReply;
    const nextStats = applyStatDelta(m.stats, pending.statDelta);
    const clueRes = pending.revealClue && profile ? maybeAdvanceClue(m, profile) : { level: m.discoveredIntentLevel, clues: m.discoveredIntentClues };

    // Replace "Wyświetlono · pisze..." on last player message
    const baseMsgs = m.messages.map((msg, idx) =>
      idx === m.messages.length - 1 && msg.sender === 'player'
        ? { ...msg, statusNote: pending.willIgnore ? 'Wyświetlono (zignorowano)' : 'Przeczytano' }
        : msg
    );

    const timeLabel = formatGameTime(curTime);
    const finalMsgs: DatingChatMessage[] = pending.willIgnore
      ? baseMsgs
      : [
          ...baseMsgs,
          {
            id: uid('dmsg_g'),
            sender: 'girl',
            text: pending.replyText,
            timeLabel,
            date: curDate,
          },
        ];

    if (!pending.willIgnore && profile) {
      nextNotifs = pushDatingNotification(
        nextNotifs,
        {
          profileId: profile.id,
          profileName: profile.name,
          type: 'message',
          title: `Wiadomość od: ${profile.name}`,
          body: pending.replyText.slice(0, 90),
          date: curDate,
          timeLabel,
          unread: true,
        },
        dp.settings.notifyMessages
      );
    }

    return {
      ...m,
      unread: !pending.willIgnore,
      messages: finalMsgs,
      stats: nextStats,
      discoveredIntentLevel: clueRes.level,
      discoveredIntentClues: clueRes.clues,
      ignoredStreak: pending.willIgnore ? m.ignoredStreak + 1 : 0,
      npcFeelsTowardPlayer: profile ? computeNpcFeels(profile, nextStats, m.argumentActive) : m.npcFeelsTowardPlayer,
      pendingReply: null,
    };
  });

  // 2. Once per new day, autonomous NPC like or NPC-initiated check-in / life event
  let nextIncoming = dp.incomingLikeIds;
  let lastAutoDate = dp.lastAutonomousLikeDate || curDate;
  if (dp.settings.autoNpcInitiatives && curDate > lastAutoDate) {
    lastAutoDate = curDate;
    changed = true;
    const prefs = dp.whoLikesMe || getDefaultWhoLikesMePrefs(save);
    const matchingCandidates = catalog
      .filter(
        (p) =>
          !dp.likedIds.includes(p.id) &&
          !dp.passedIds.includes(p.id) &&
          !dp.incomingLikeIds.includes(p.id) &&
          !dp.matches.some((m) => m.profileId === p.id) &&
          (dp.playerProfile.seekingGender === 'any' ||
            (dp.playerProfile.seekingGender === 'women' && p.gender === 'woman') ||
            (dp.playerProfile.seekingGender === 'men' && p.gender === 'man')) &&
          doesNpcLikePlayerBack(save, p)
      )
      .map((p) => ({ p, m: matchesWhoLikesMePrefs(p, prefs) }))
      .sort((a, b) => Number(b.m.matched) - Number(a.m.matched) || b.m.score - a.m.score);
    const candidate = matchingCandidates[0]?.p;
    if (candidate) {
      const pSpec = getPersonalitySpec(candidate.personalityType);
      nextIncoming = [candidate.id, ...nextIncoming].slice(0, 24);
      nextNotifs = pushDatingNotification(
        nextNotifs,
        {
          profileId: candidate.id,
          profileName: candidate.name,
          type: 'like_received',
          title: `${candidate.name} polubił/a Twój profil`,
          body: `${pSpec.emoji} ${pSpec.label} · ${candidate.name} (${candidate.age} l., ${candidate.city}) chce Cię poznać.`,
          date: curDate,
          timeLabel: formatGameTime(curTime),
          unread: true,
        },
        dp.settings.notifyLikes
      );
    }

    // Also allow 1 existing active match to proactively send a message / life event or propose a date!
    const activeMatchIdx = nextMatches.findIndex(
      (m) => !m.blocked && !m.conversationDeleted && m.stage !== 'broken_up' && m.stage !== 'none' && !m.pendingReply && m.lastInteractionDate !== curDate
    );
    if (activeMatchIdx >= 0) {
      const m = nextMatches[activeMatchIdx];
      const npc = catalog.find((p) => p.id === m.profileId);
      if (npc && !npc.trueIntentions.includes('not_interested')) {
        const shouldSeduceForMoney = isExploitativeMoneySeeker(npc, m) && !m.pendingMaterialWish;
        const nextWish = shouldSeduceForMoney
          ? buildMaterialWishForMatch(npc, curDate, m.messages.length)
          : m.pendingMaterialWish;
        const shouldProposeDate = !shouldSeduceForMoney && m.phoneNumberExchanged && !m.pendingDateInvite && m.stats.interest >= 50;
        const proposedType = shouldProposeDate ? pickPreferredDateTypeForProfile(npc, save) : null;
        const inviteObj =
          shouldProposeDate && proposedType
            ? buildNpcDateInvite(npc, proposedType, curDate, formatGameTime(curTime), 'sms')
            : m.pendingDateInvite;
        const lifeLine = npc.lifeEventsPool[m.messages.length % npc.lifeEventsPool.length];
        const rawProactiveMsg = shouldSeduceForMoney && nextWish
          ? nextWish.seductivePitch
          : inviteObj && shouldProposeDate
            ? inviteObj.message
            : m.stats.interest >= 58
              ? `Hej! Właśnie o Tobie pomyślałam/em — ${lifeLine.charAt(0).toLowerCase()}${lifeLine.slice(1)} Co u Ciebie dzisiaj?`
              : `Hej, jak mija dzień? U mnie spokojnie — ${lifeLine.charAt(0).toLowerCase()}${lifeLine.slice(1)}`;
        const proactiveMsg = maybeAppendCuteMessageSuffix(rawProactiveMsg, npc, m);
        nextMatches[activeMatchIdx] = {
          ...m,
          unread: true,
          npcLifeEventCurrent: lifeLine,
          lastInteractionDate: curDate,
          pendingDateInvite: inviteObj,
          pendingMaterialWish: nextWish,
          messages: [
            ...m.messages,
            {
              id: uid('dmsg_auto'),
              sender: 'girl',
              text: proactiveMsg,
              timeLabel: formatGameTime(curTime),
              date: curDate,
            },
          ],
        };
        nextNotifs = pushDatingNotification(
          nextNotifs,
          {
            profileId: npc.id,
            profileName: npc.name,
            type: shouldProposeDate ? 'date_invite' : 'message',
            title: shouldSeduceForMoney
              ? `${npc.name} kusi Cię wiadomością 💋`
              : shouldProposeDate
                ? `${npc.name} proponuje randkę!`
                : `${npc.name} zaczął/ęła rozmowę`,
            body: proactiveMsg.slice(0, 90),
            date: curDate,
            timeLabel: formatGameTime(curTime),
            unread: true,
          },
          dp.settings.notifyMessages
        );
      }
    }
  }

  if (!changed) return save;

  return {
    ...save,
    datingPortal: {
      ...dp,
      matches: nextMatches,
      incomingLikeIds: nextIncoming,
      notifications: nextNotifs,
      lastAutonomousLikeDate: lastAutoDate,
      lastSimMinuteStamp: stamp,
    },
  };
}

export function updateDatingPortalSettings(
  save: SaveGame,
  patch: Partial<DatingPortalSettings>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      settings: {
        ...dp.settings,
        ...patch,
      },
    },
  };
}

// ============================================================================
// DISPLAY HELPERS (PRESERVING BACKWARDS-COMPATIBLE EXPORTS)
// ============================================================================

export function getTraitLabel(traitId: DatingTraitId): string {
  return DATING_TRAIT_SPECS.find((t) => t.id === traitId)?.label ?? traitId;
}

export function getGoalLabel(goalId: DatingGoalId): string {
  return DATING_GOAL_SPECS.find((g) => g.id === goalId)?.label ?? 'Poznawanie się';
}

export function getRelationshipStageLabel(stage: DatingRelationshipStage): string {
  switch (stage) {
    case 'none':
      return 'Obserwowany profil';
    case 'talking':
      return 'Rozmowa na czacie';
    case 'acquaintance':
      return 'Znajomość';
    case 'dating':
      return 'Randkowanie';
    case 'relationship':
      return 'Stały związek';
    case 'engaged':
      return 'Zaręczeni';
    case 'cohabiting':
      return 'Wspólne mieszkanie';
    case 'married':
      return 'Małżeństwo 💍';
    case 'friendship':
      return 'Przyjaźń';
    case 'casual':
      return 'Luźna relacja';
    case 'broken_up':
      return 'Po rozstaniu';
    default:
      return 'Kontakt';
  }
}

export function getFeelingLabel(id: DatingPlayerFeelingId): string {
  return DATING_PLAYER_FEELINGS.find((f) => f.id === id)?.label ?? id;
}

export function getIntentionLabel(id: DatingNpcIntentionId): string {
  return DATING_NPC_INTENTION_SPECS.find((i) => i.id === id)?.label ?? id;
}

export function getLookingForLabel(lookingFor: DatingLookingFor): string {
  return DATING_LOOKING_FOR_OPTIONS.find((o) => o.id === lookingFor)?.label ?? 'Kawa i rozmowy';
}

export function getSmokingLabel(habit: DatingPlayerSmokingHabit): string {
  return DATING_SMOKING_OPTIONS.find((o) => o.id === habit)?.label ?? 'Okazjonalnie';
}

export function getDrinkingLabel(habit: DatingPlayerDrinkingHabit): string {
  return DATING_DRINKING_OPTIONS.find((o) => o.id === habit)?.label ?? 'Okazjonalnie';
}

export function getApproachLabel(approach: DatingPlayerApproach): string {
  return DATING_APPROACH_OPTIONS.find((o) => o.id === approach)?.label ?? 'Szczerość i bez gierek';
}

export function updatePlayerDatingProfile(
  save: SaveGame,
  patch: Partial<DatingPlayerProfile>
): SaveGame {
  return createOrUpdatePlayerProfile(save, patch);
}

export function updatePlayerDatingAvatar(
  save: SaveGame,
  patch: Partial<DatingPlayerAvatarStyle>
): SaveGame {
  const dp = ensureDatingPortalState(save);
  return createOrUpdatePlayerProfile(save, {
    avatar: {
      ...dp.playerProfile.avatar,
      ...patch,
    },
  });
}

export function togglePlayerDatingInterest(save: SaveGame, interest: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  const current = dp.playerProfile.interests;
  const exists = current.includes(interest);
  if (exists) {
    return createOrUpdatePlayerProfile(save, {
      interests: current.filter((item) => item !== interest),
    });
  }
  if (current.length >= 6) return save;
  return createOrUpdatePlayerProfile(save, {
    interests: [...current, interest],
  });
}

export function resetPlayerDatingProfile(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  return {
    ...save,
    datingPortal: {
      ...dp,
      playerProfile: getDefaultPlayerDatingProfile(save),
    },
  };
}

export function getDatingProfileCompleteness(profile: DatingPlayerProfile): {
  percent: number;
  filledFields: number;
  totalFields: number;
  missingHints: string[];
} {
  const checks: Array<{ ok: boolean; label: string }> = [
    { ok: profile.displayName.trim().length >= 2, label: 'Imię lub nick' },
    { ok: profile.city.trim().length >= 2, label: 'Miasto' },
    { ok: profile.headline.trim().length >= 4, label: 'Nagłówek / zajęcie' },
    { ok: profile.bio.trim().length >= 20, label: 'Opis o sobie (min. 20 znaków)' },
    { ok: profile.interests.length >= 2, label: 'Min. 2 zainteresowania' },
    { ok: profile.photos.length >= 1, label: 'Przynajmniej 1 zdjęcie' },
    { ok: profile.promptAnswer.trim().length >= 8, label: 'Odpowiedź na pytanie zaczepne' },
  ];
  const filledFields = checks.filter((c) => c.ok).length;
  const totalFields = checks.length;
  return {
    percent: Math.round((filledFields / totalFields) * 100),
    filledFields,
    totalFields,
    missingHints: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

export function getSharedGirlProfileHints(
  playerProfile: DatingPlayerProfile,
  npc: DatingProfile
): string[] {
  const hints: string[] = [];
  if (
    playerProfile.showCity &&
    playerProfile.city.trim() &&
    npc.city.toLowerCase() === playerProfile.city.trim().toLowerCase()
  ) {
    hints.push(`To samo miasto (${npc.city})`);
  }
  if (
    playerProfile.smokingHabit === 'zero' &&
    playerProfile.drinkingHabit === 'zero' &&
    npc.traits.includes('bez_nalogow')
  ) {
    hints.push('Styl bez używek');
  }
  const sharedInterests = playerProfile.interests.filter((i) => npc.interests.includes(i));
  if (sharedInterests.length > 0) {
    hints.push(`Wspólne: ${sharedInterests[0]}`);
  }
  return hints.slice(0, 2);
}

// ============================================================================
// CUSTOM PRIVATE PHOTOS FOR ANY BLISKO.PL PERSON
// ============================================================================

export function getEffectiveNpcPhotos(
  dp: DatingPortalState | undefined,
  profile: DatingProfile | undefined | null
): DatingNpcPhoto[] {
  if (!profile) return [];
  const custom = dp?.customNpcPhotos?.[profile.id];
  if (!Array.isArray(custom) || custom.length === 0) {
    return profile.photos;
  }
  const sortedCustom = [...custom].sort((a, b) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0));
  return [...sortedCustom, ...profile.photos];
}

export function getCustomNpcPhotos(
  dp: DatingPortalState | undefined,
  profileId: string
): DatingNpcPhoto[] {
  const list = dp?.customNpcPhotos?.[profileId];
  return Array.isArray(list) ? list : [];
}

export function addCustomNpcPhoto(
  save: SaveGame,
  profileId: string,
  payload: {
    dataUrl: string;
    caption?: string;
    category?: DatingPhotoCategoryId;
    makeMain?: boolean;
  }
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const existing = getCustomNpcPhotos(dp, profileId);
  const shouldBeMain = payload.makeMain ?? existing.length === 0;
  const newPhoto: DatingNpcPhoto = {
    id: `custom_npc_photo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    url: payload.dataUrl,
    category: payload.category || 'selfie_portrait',
    caption: (payload.caption || 'Prywatne zdjęcie').trim().slice(0, 48),
    sceneTheme: 'portrait',
    isCustom: true,
    isMain: shouldBeMain,
    createdDate: save.currentDate,
  };
  const updatedList = [
    ...(shouldBeMain ? existing.map((p) => ({ ...p, isMain: false })) : existing),
    newPhoto,
  ].slice(-8);

  return {
    ...save,
    datingPortal: {
      ...dp,
      customNpcPhotos: {
        ...(dp.customNpcPhotos || {}),
        [profileId]: updatedList,
      },
    },
  };
}

export function setMainCustomNpcPhoto(
  save: SaveGame,
  profileId: string,
  photoId: string
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const existing = getCustomNpcPhotos(dp, profileId);
  if (existing.length === 0) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      customNpcPhotos: {
        ...(dp.customNpcPhotos || {}),
        [profileId]: existing.map((p) => ({ ...p, isMain: p.id === photoId })),
      },
    },
  };
}

export function deleteCustomNpcPhoto(
  save: SaveGame,
  profileId: string,
  photoId: string
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const existing = getCustomNpcPhotos(dp, profileId);
  const filtered = existing.filter((p) => p.id !== photoId);
  const nextList =
    filtered.length > 0 && !filtered.some((p) => p.isMain)
      ? filtered.map((p, idx) => ({ ...p, isMain: idx === 0 }))
      : filtered;
  const nextMap = { ...(dp.customNpcPhotos || {}) };
  if (nextList.length === 0) {
    delete nextMap[profileId];
  } else {
    nextMap[profileId] = nextList;
  }
  return {
    ...save,
    datingPortal: {
      ...dp,
      customNpcPhotos: nextMap,
    },
  };
}

export function resetCustomNpcPhotos(save: SaveGame, profileId: string): SaveGame {
  const dp = ensureDatingPortalState(save);
  const nextMap = { ...(dp.customNpcPhotos || {}) };
  delete nextMap[profileId];
  return {
    ...save,
    datingPortal: {
      ...dp,
      customNpcPhotos: nextMap,
    },
  };
}

// ============================================================================
// PARTNER ROLE LABELS, LIVE COMPANION & ROMANTIC GESTURES
// ============================================================================

export function getPartnerRoleLabel(
  profile: Pick<DatingProfile, 'gender'>,
  stage: DatingRelationshipStage | undefined
): string {
  const isMan = profile.gender === 'man';
  switch (stage) {
    case 'married':
      return isMan ? 'Mąż' : 'Żona';
    case 'engaged':
      return isMan ? 'Narzeczony' : 'Narzeczona';
    case 'cohabiting':
    case 'relationship':
      return isMan ? 'Chłopak' : 'Dziewczyna';
    case 'dating':
      return isMan ? 'Partner z randek' : 'Partnerka z randek';
    case 'casual':
      return isMan ? 'Bliska relacja' : 'Bliska relacja';
    case 'friendship':
      return isMan ? 'Przyjaciel' : 'Przyjaciółka';
    default:
      return isMan ? 'Znajomy' : 'Znajoma';
  }
}

export function getPrimaryPartnerMatch(dp: DatingPortalState | undefined): DatingMatchRecord | null {
  if (!dp) return null;
  const activeMatches = dp.matches.filter((m) => !m.blocked && m.stage !== 'none' && m.stage !== 'broken_up');
  if (activeMatches.length === 0) return null;
  const stagePriority: Record<DatingRelationshipStage, number> = {
    married: 7,
    engaged: 6,
    cohabiting: 5,
    relationship: 4,
    dating: 3,
    casual: 2,
    friendship: 1,
    acquaintance: 1,
    talking: 0,
    none: 0,
    broken_up: -1,
  };
  return [...activeMatches].sort((a, b) => {
    const diff = (stagePriority[b.stage] ?? 0) - (stagePriority[a.stage] ?? 0);
    if (diff !== 0) return diff;
    return b.stats.sympathy + b.stats.attachment - (a.stats.sympathy + a.stats.attachment);
  })[0];
}

export interface RomanticActionSpec {
  id: DatingRomanticActionId;
  label: string;
  shortLabel: string;
  emoji: string;
  category: DatingRomanticActionCategory;
  durationMinutes: number;
  description: string;
}

export const DATING_ROMANTIC_ACTION_SPECS: readonly RomanticActionSpec[] = [
  // Słodkie i czułe
  {
    id: 'nice_talk',
    label: 'Miła rozmowa',
    shortLabel: 'Miła rozmowa',
    emoji: '💬',
    category: 'sweet',
    durationMinutes: 4,
    description: 'Ciepła, szczera rozmowa poprawiająca bliskość i humor.',
  },
  {
    id: 'compliment',
    label: 'Powiedz komplement',
    shortLabel: 'Komplementy',
    emoji: '😊',
    category: 'sweet',
    durationMinutes: 3,
    description: 'Szczery, ciepły komplement poprawiający sympatię.',
  },
  {
    id: 'pet_names',
    label: 'Mów do niej zdrobniale',
    shortLabel: 'Zdrobniale',
    emoji: '🥰',
    category: 'sweet',
    durationMinutes: 2,
    description: 'Czułe słowa jak „kochanie”, „skarbie”, „słoneczko” czy „kotku”.',
  },
  {
    id: 'sweet_gaze',
    label: 'Czułe spojrzenie w oczy',
    shortLabel: 'Czułe spojrzenie',
    emoji: '🥺',
    category: 'sweet',
    durationMinutes: 2,
    description: 'Urocze, długie spojrzenie w oczy z ciepłym uśmiechem.',
  },
  {
    id: 'forehead_kiss',
    label: 'Buzi w czółko',
    shortLabel: 'W czółko',
    emoji: '😚',
    category: 'sweet',
    durationMinutes: 2,
    description: 'Przesłodki, opiekuńczy buziak w czoło.',
  },
  {
    id: 'hand_kiss',
    label: 'Pocałuj w dłoń',
    shortLabel: 'W dłoń',
    emoji: '🌹',
    category: 'sweet',
    durationMinutes: 2,
    description: 'Szarmancki i uroczy pocałunek w dłoń.',
  },
  {
    id: 'whisper_sweet',
    label: 'Słodki szept na ucho',
    shortLabel: 'Słodki szept',
    emoji: '🫧',
    category: 'sweet',
    durationMinutes: 3,
    description: 'Urocze, ciepłe słowa szeptane cichutko tuż przy uchu.',
  },
  {
    id: 'give_jacket',
    label: 'Okryj swoją bluzą / kurtką',
    shortLabel: 'Oddaj bluzę',
    emoji: '🧥',
    category: 'sweet',
    durationMinutes: 3,
    description: 'Ciepły, opiekuńczy gest, po którym od razu czuje się wyjątkowo.',
  },
  {
    id: 'carry_arms',
    label: 'Weź na ręce / na barana',
    shortLabel: 'Na ręce',
    emoji: '🤍',
    category: 'sweet',
    durationMinutes: 4,
    description: 'Zabawny, uroczy moment pełen śmiechu i bliskości.',
  },

  // Miłe, przyjemne i romantyczne
  {
    id: 'hold_hands',
    label: 'Złapmy się za rękę',
    shortLabel: 'Za rękę',
    emoji: '🤝',
    category: 'pleasant',
    durationMinutes: 5,
    description: 'Splatajcie dłonie i idźcie blisko obok siebie.',
  },
  {
    id: 'hug',
    label: 'Przytul się',
    shortLabel: 'Przytul',
    emoji: '🤗',
    category: 'pleasant',
    durationMinutes: 5,
    description: 'Ciepłe, długie przytulenie na poprawę nastroju.',
  },
  {
    id: 'hair_stroke',
    label: 'Gładź po włosach',
    shortLabel: 'Po włosach',
    emoji: '💆',
    category: 'pleasant',
    durationMinutes: 4,
    description: 'Przesuwaj palcami po włosach i policzku dla błogiego relaksu.',
  },
  {
    id: 'slow_dance',
    label: 'Wolny taniec razem',
    shortLabel: 'Wolny taniec',
    emoji: '💃',
    category: 'pleasant',
    durationMinutes: 8,
    description: 'Przytuleni kołyszecie się powoli w rytm muzyki.',
  },
  {
    id: 'shoulder_massage',
    label: 'Przyjemny masaż ramion',
    shortLabel: 'Masaż ramion',
    emoji: '🙌',
    category: 'pleasant',
    durationMinutes: 6,
    description: 'Rozluźniający dotyk ramion i karku, który zdejmuje cały stres.',
  },
  {
    id: 'caress',
    label: 'Pomiziaj',
    shortLabel: 'Pomiziaj',
    emoji: '💞',
    category: 'pleasant',
    durationMinutes: 4,
    description: 'Delikatne głaskanie po policzku, włosach i karku.',
  },
  {
    id: 'kiss_cheek',
    label: 'Pocałuj w policzek',
    shortLabel: 'W policzek',
    emoji: '😘',
    category: 'pleasant',
    durationMinutes: 2,
    description: 'Delikatny, słodki buziak w policzek.',
  },
  {
    id: 'walk_together',
    label: 'Pójdźmy razem na spacer',
    shortLabel: 'Spacer',
    emoji: '🚶',
    category: 'pleasant',
    durationMinutes: 15,
    description: 'Przespacerujcie się razem ramię w ramię po okolicy.',
  },
  {
    id: 'couple_selfie',
    label: 'Zróbmy wspólne zdjęcie',
    shortLabel: 'Selfie',
    emoji: '🤳',
    category: 'pleasant',
    durationMinutes: 5,
    description: 'Wspólna pamiątka do zapisania wspomnień.',
  },

  // Seksowne i uwodzące
  {
    id: 'seduce_words',
    label: 'Uwodzicielskie słówka na ucho',
    shortLabel: 'Uwodź słowem',
    emoji: '😈',
    category: 'sexy',
    durationMinutes: 3,
    description: 'Zmysłowy, pewny siebie flirt rozpalający wyobraźnię.',
  },
  {
    id: 'waist_pull',
    label: 'Przyciągnij za talię',
    shortLabel: 'Za talię',
    emoji: '🔥',
    category: 'sexy',
    durationMinutes: 3,
    description: 'Zdecydowane objęcie w talii i spojrzenie z bliska.',
  },
  {
    id: 'touch_leg',
    label: 'Złap za nogę / udo',
    shortLabel: 'Złap za udo',
    emoji: '🦵',
    category: 'sexy',
    durationMinutes: 3,
    description: 'Zmysłowe położenie dłoni na udzie lub kolanie.',
  },
  {
    id: 'touch_her',
    label: 'Dotykaj zmysłowo',
    shortLabel: 'Zmysłowy dotyk',
    emoji: '✨',
    category: 'sexy',
    durationMinutes: 4,
    description: 'Gorący dotyk dłoni, bioder i pleców.',
  },
  {
    id: 'neck_kiss',
    label: 'Pocałuj w szyję',
    shortLabel: 'W szyję',
    emoji: '🫦',
    category: 'sexy',
    durationMinutes: 4,
    description: 'Powolne, gorące pocałunki po szyi wywołujące dreszcze.',
  },
  {
    id: 'kiss',
    label: 'Pocałuj',
    shortLabel: 'Pocałuj',
    emoji: '💋',
    category: 'sexy',
    durationMinutes: 3,
    description: 'Romantyczny pocałunek (wymaga trochę chemii lub relacji).',
  },
  {
    id: 'passionate_kiss',
    label: 'Namiętny, głęboki pocałunek',
    shortLabel: 'Namiętny buziak',
    emoji: '❤️‍🔥',
    category: 'sexy',
    durationMinutes: 5,
    description: 'Długi, intensywny pocałunek bez tchu.',
  },
  {
    id: 'sensual_massage',
    label: 'Zmysłowy masaż pleców i bioder',
    shortLabel: 'Zmysłowy masaż',
    emoji: '💫',
    category: 'sexy',
    durationMinutes: 8,
    description: 'Gorący, powolny dotyk rozgrzewający całe ciało.',
  },
  {
    id: 'lap_tease',
    label: 'Zmysłowe drażnienie i bliskość',
    shortLabel: 'Gorący flirt',
    emoji: '👠',
    category: 'sexy',
    durationMinutes: 6,
    description: 'Intensywna gra zmysłów, muśnięcia i gorąca chemia między Wami.',
  },

  // Długie i mocne podniecenie
  {
    id: 'intense_arousal',
    label: 'Długie i mocne podniecenie',
    shortLabel: 'Mocne podniecenie',
    emoji: '💦',
    category: 'intense',
    durationMinutes: 10,
    description: 'Wywołaj długą, niezwykle przyjemną falę podniecenia i motylków w brzuchu.',
  },

  // Systemowe
  {
    id: 'release_hands',
    label: 'Puść rękę',
    shortLabel: 'Puść rękę',
    emoji: '✋',
    category: 'system',
    durationMinutes: 0,
    description: 'Idźcie dalej swobodnie obok siebie.',
  },
  {
    id: 'end_meetup',
    label: 'Pożegnaj się',
    shortLabel: 'Pożegnaj',
    emoji: '👋',
    category: 'system',
    durationMinutes: 2,
    description: 'Ciepłe pożegnanie — partnerka będzie dostępna do przywołania w aplikacji.',
  },
] as const;

export function summonDatingCompanion(
  save: SaveGame,
  profileId: string,
  initialMode: DatingCompanionMode = 'walking'
): { nextState: SaveGame; started: boolean; feedback: string } {
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  if (!profile) {
    return { nextState: save, started: false, feedback: 'Nie znaleziono tej osoby.' };
  }
  const match = dp.matches.find((m) => m.profileId === profileId && !m.blocked && m.stage !== 'broken_up');
  const roleLabel = getPartnerRoleLabel(profile, match?.stage);

  if (!match) {
    const likeRes = likeDatingProfile(save, profileId);
    const updatedDp = ensureDatingPortalState(likeRes.nextState);
    const createdMatch = updatedDp.matches.find((m) => m.profileId === profileId);
    if (!createdMatch) {
      return {
        nextState: likeRes.nextState,
        started: false,
        feedback: `${profile.name} musi najpierw odwzajemnić polubienie na Blisko.pl, żeby spotkać się na żywo.`,
      };
    }
    const companion: DatingCompanionState = {
      active: true,
      profileId,
      mode: initialMode,
      startedDate: save.currentDate,
      lastActionLabel: 'Spotkanie na żywo',
      lastReactionText: maybeAppendCuteMessageSuffix(
        `${profile.name} podbiega z uśmiechem: „Hej! Fajnie było w końcu zobaczyć się na żywo!”`,
        profile,
        createdMatch,
        true
      ),
      lastReactionAccepted: true,
      mood: 70,
      warmth: 50,
      animationToken: 1,
    };
    return {
      nextState: {
        ...likeRes.nextState,
        datingPortal: {
          ...updatedDp,
          activeHomeVisit: null,
          activeCompanion: companion,
          lastDismissedCompanion: null,
        },
      },
      started: true,
      feedback: `❤️ ${roleLabel} (${profile.name}) pojawił/a się obok Ciebie!`,
    };
  }

  const moodBase = clamp(Math.round((match.stats.sympathy + match.stats.interest) / 2), 35, 100);
  const warmthBase = clamp(Math.round((match.stats.trust + match.stats.attachment) / 2), 30, 100);
  const greeting = maybeAppendCuteMessageSuffix(
    match.stage === 'relationship' || match.stage === 'engaged' || match.stage === 'cohabiting'
      ? `${profile.name} biegnie do Ciebie z szerokim uśmiechem: „Hej kochanie! Tęskniłam/em, co robimy?”`
      : `${profile.name} uśmiecha się i macha: „Hej! Super, że się odezwałeś — jestem już obok.”`,
    profile,
    match,
    true
  );

  const companion: DatingCompanionState = {
    active: true,
    profileId,
    mode: initialMode,
    startedDate: save.currentDate,
    lastActionLabel: 'Obok Ciebie',
    lastReactionText: greeting,
    lastReactionAccepted: true,
    mood: moodBase,
    warmth: warmthBase,
    animationToken: (dp.activeCompanion?.animationToken ?? 0) + 1,
  };

  return {
    nextState: {
      ...save,
      datingPortal: {
        ...dp,
        activeHomeVisit: null,
        activeCompanion: companion,
        lastDismissedCompanion: null,
      },
    },
    started: true,
    feedback: `❤️ ${roleLabel} ${profile.name} jest już obok Ciebie!`,
  };
}

export function dismissDatingCompanion(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  if (!dp.activeCompanion) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      activeCompanion: null,
      lastDismissedCompanion: {
        profileId: dp.activeCompanion.profileId,
        dismissedDate: save.currentDate,
        dismissedTimeMinutes: save.currentTimeMinutes,
      },
    },
  };
}

export function clearDismissedCompanionRecall(save: SaveGame): SaveGame {
  const dp = ensureDatingPortalState(save);
  if (!dp.lastDismissedCompanion) return save;
  return {
    ...save,
    datingPortal: {
      ...dp,
      lastDismissedCompanion: null,
    },
  };
}

export function setDatingCompanionInVehicle(
  save: SaveGame,
  inVehicle: boolean,
  vehicleCarId?: string | null
): SaveGame {
  const dp = ensureDatingPortalState(save);
  const comp = dp.activeCompanion;
  if (!comp || !comp.active) return save;
  const profile = getDatingProfileById(comp.profileId, dp.extraSeed);
  const nextComp: DatingCompanionState = {
    ...comp,
    inVehicle,
    vehicleCarId: inVehicle ? (vehicleCarId ?? comp.vehicleCarId ?? null) : null,
    mode: inVehicle ? 'in_car' : comp.mode === 'in_car' ? 'walking' : comp.mode,
    lastActionLabel: inVehicle ? 'W pojeździe' : 'Obok Ciebie',
    lastReactionText: inVehicle
      ? `${profile?.name ?? 'Partnerka'} wsiadła na fotel pasażera i zapięła pasy: „Jedziemy! ❤️”`
      : `${profile?.name ?? 'Partnerka'} wysiadła z samochodu i stanęła obok Ciebie.`,
    animationToken: comp.animationToken + 1,
  };
  return {
    ...save,
    datingPortal: {
      ...dp,
      activeCompanion: nextComp,
    },
  };
}

export function performRomanticAction(
  save: SaveGame,
  profileId: string,
  actionId: DatingRomanticActionId
): { nextState: SaveGame; accepted: boolean; reactionText: string } {
  const dp = ensureDatingPortalState(save);
  const profile = getDatingProfileById(profileId, dp.extraSeed);
  const match = dp.matches.find((m) => m.profileId === profileId && !m.blocked);
  const spec = DATING_ROMANTIC_ACTION_SPECS.find((a) => a.id === actionId);
  if (!profile || !spec) {
    return { nextState: save, accepted: false, reactionText: 'Nie znaleziono tej osoby.' };
  }
  if (!match) {
    return {
      nextState: save,
      accepted: false,
      reactionText: `Najpierw poznaj ${profile.name} na Blisko.pl (polubcie się nawzajem).`,
    };
  }

  if (actionId === 'end_meetup') {
    const bye = `${profile.name} uśmiecha się ciepło na pożegnanie: „Dzięki za wspólny czas! Napisz później ❤️”`;
    return {
      nextState: {
        ...save,
        currentTimeMinutes: (save.currentTimeMinutes + spec.durationMinutes) % 1440,
        datingPortal: {
          ...dp,
          activeCompanion: null,
          lastDismissedCompanion: {
            profileId,
            dismissedDate: save.currentDate,
            dismissedTimeMinutes: save.currentTimeMinutes,
          },
        },
      },
      accepted: true,
      reactionText: bye,
    };
  }

  const prevComp: DatingCompanionState =
    dp.activeCompanion?.active && dp.activeCompanion.profileId === profileId
      ? dp.activeCompanion
      : {
          active: true,
          profileId,
          mode: 'walking',
          startedDate: save.currentDate,
          lastActionLabel: 'Spotkanie',
          lastReactionText: '',
          lastReactionAccepted: true,
          mood: clamp(Math.round((match.stats.sympathy + match.stats.interest) / 2), 35, 100),
          warmth: clamp(Math.round((match.stats.trust + match.stats.attachment) / 2), 30, 100),
          animationToken: 0,
        };

  let accepted = true;
  let reactionText = '';
  let nextMode: DatingCompanionMode = prevComp.mode;
  let statDelta: Partial<DatingRelationshipStats> = {};
  let happyDelta = 0;
  let stressDelta = 0;
  let warmthDelta = 0;
  let moodDelta = 0;
  let arousalDelta = 0;

  const isInCar = Boolean(prevComp.inVehicle);
  const isCommitted =
    match.stage === 'relationship' ||
    match.stage === 'engaged' ||
    match.stage === 'cohabiting' ||
    match.stage === 'married';
  const isSweet = spec.category === 'sweet';

  switch (actionId) {
    case 'nice_talk': {
      const talkLines = isInCar
        ? [
            `Rozmawiacie swobodnie w trasie — ${profile.name} patrzy na Ciebie ciepło z fotela pasażera i śmieje się do łez. 💬❤️`,
            `${profile.name} podkręca cicho radio i opowiada z uśmiechem: „Uwielbiam z Tobą tak rozmawiać.”`,
            `Miła rozmowa podczas jazdy szybko skraca drogę — czujesz pełen luz i świetne porozumienie.`,
          ]
        : [
            `${profile.name} słucha Cię z pełną uwagą i uśmiecha się ciepło: „Z Tobą można rozmawiać godzinami.”`,
            `Rozmawiacie o życiu, muzyce i wspólnych planach — między Wami czuć naturalną bliskość.`,
            `${profile.name} śmieje się serdecznie z Twojej historii i przysuwa się trochę bliżej.`,
          ];
      reactionText = talkLines[Math.floor(Math.random() * talkLines.length)];
      statDelta = { sympathy: 7, trust: 6, interest: 6, attachment: 4 };
      happyDelta = 6;
      stressDelta = -8;
      warmthDelta = 7;
      moodDelta = 8;
      arousalDelta = 3;
      break;
    }
    case 'pet_names': {
      const petLines = [
        `Mówisz czule: „Kochanie, skarbie...” — ${profile.name} od razu mięknie i rumieni się z uśmiechem: „Powtórz to jeszcze raz”`,
        `Szepczesz czule „słoneczko” i „kotku” — ${profile.name} patrzy Ci w oczy zachwycona takim ciepłem!`,
        `${profile.name} uśmiecha się słodko słysząc Twoje zdrobnienia: „Uwielbiam, jak tak do mnie mówisz”`,
      ];
      reactionText = petLines[Math.floor(Math.random() * petLines.length)];
      statDelta = { sympathy: 6, attraction: 7, attachment: 8, trust: 4 };
      happyDelta = 6;
      stressDelta = -7;
      warmthDelta = 10;
      moodDelta = 9;
      arousalDelta = 9;
      break;
    }
    case 'sweet_gaze': {
      const lines = [
        `Patrzycie sobie długo w oczy — ${profile.name} lekko się rumieni i szepcze: „Masz najcieplejsze spojrzenie na świecie…”`,
        `${profile.name} chowa na chwilę twarz w dłoniach z uroczym uśmiechem: „Przestań tak słodko patrzeć, bo się rozpłynę!”`,
      ];
      reactionText = lines[Math.floor(Math.random() * lines.length)];
      statDelta = { sympathy: 7, attraction: 6, attachment: 8, trust: 5 };
      happyDelta = 7;
      stressDelta = -8;
      warmthDelta = 11;
      moodDelta = 9;
      arousalDelta = 8;
      break;
    }
    case 'forehead_kiss': {
      reactionText = `Całujesz ${profile.name} czule w czółko — zamyka oczy z błogim uśmiechem: „To było takie kochane i bezpieczne…”`;
      statDelta = { trust: 9, sympathy: 8, attachment: 9 };
      happyDelta = 8;
      stressDelta = -9;
      warmthDelta = 12;
      moodDelta = 10;
      arousalDelta = 6;
      break;
    }
    case 'hand_kiss': {
      reactionText = `Unosisz dłoń ${profile.name} i delikatnie ją całujesz — „Ojejku, czuję się przy Tobie jak w filmie!”`;
      statDelta = { sympathy: 7, attraction: 6, trust: 6, attachment: 6 };
      happyDelta = 7;
      stressDelta = -6;
      warmthDelta = 9;
      moodDelta = 8;
      arousalDelta = 7;
      break;
    }
    case 'whisper_sweet': {
      reactionText = `Szepczesz ${profile.name} coś przesłodkiego tuż przy uchu — dostaje uroczych rumieńców i wtula się mocniej: „Jesteś najsłodszy/a na świecie…”`;
      statDelta = { sympathy: 7, attraction: 7, attachment: 9 };
      happyDelta = 8;
      stressDelta = -8;
      warmthDelta = 12;
      moodDelta = 10;
      arousalDelta = 10;
      break;
    }
    case 'give_jacket': {
      reactionText = `Zdejmujesz swoją bluzę i okrywasz nią ${profile.name} — od razu wtula się w materiał z Twoim zapachem: „Ale cieplutko… dziękuję skarbie!”`;
      statDelta = { trust: 9, sympathy: 9, attachment: 10, commitment: 4 };
      happyDelta = 8;
      stressDelta = -9;
      warmthDelta = 14;
      moodDelta = 10;
      arousalDelta = 5;
      break;
    }
    case 'carry_arms': {
      if (!isCommitted && match.stats.sympathy < 38) {
        accepted = false;
        reactionText = `${profile.name} śmieje się speszony/a: „Haha, może jak się jeszcze trochę lepiej poznamy!”`;
      } else {
        reactionText = `Podnosisz ${profile.name} na ręce — wybucha radosnym śmiechem i obejmuje Cię za szyję: „Wariat! Haha, nigdy mnie nie puszczaj!”`;
        statDelta = { sympathy: 8, attraction: 8, attachment: 8, interest: 6 };
        happyDelta = 10;
        stressDelta = -10;
        warmthDelta = 12;
        moodDelta = 11;
        arousalDelta = 10;
      }
      break;
    }
    case 'hold_hands':
      if (!isCommitted && match.stats.sympathy < 32 && match.stats.trust < 28) {
        accepted = false;
        reactionText = `${profile.name} uśmiecha się lekko zawstydzony/a: „Może najpierw jeszcze trochę pogadajmy, dobrze?”`;
      } else {
        nextMode = isInCar ? 'in_car' : 'holding_hands';
        reactionText = isInCar
          ? `${profile.name} kładzie swoją dłoń na Twojej na konsoli środkowej i splata z Tobą palce! 🤝❤️`
          : `${profile.name} z uśmiechem chwyta Twoją dłoń i splata palce z Twoimi — idziecie teraz za rękę! 🤝❤️`;
        statDelta = { sympathy: 5, trust: 4, attachment: 7, attraction: 4 };
        happyDelta = 6;
        stressDelta = -7;
        warmthDelta = 9;
        moodDelta = 7;
        arousalDelta = 5;
      }
      break;
    case 'release_hands':
      nextMode = isInCar ? 'in_car' : 'walking';
      reactionText = isInCar
        ? `Puszczacie dłonie w aucie z ciepłym uśmiechem.`
        : `Puszczacie ręce i idziecie dalej swobodnie obok siebie.`;
      break;
    case 'hug':
      if (!isCommitted && match.stats.sympathy < 28) {
        accepted = false;
        reactionText = `${profile.name} cofa się o pół kroku: „Wolę jeszcze chwilę się poznać, zanim się przytulimy.”`;
      } else {
        nextMode = isInCar ? 'in_car' : 'hugging';
        reactionText = isInCar
          ? `${profile.name} nachyla się z fotela pasażera i mocno Cię przytula. 🤗❤️`
          : `Mocno i ciepło się przytulacie — ${profile.name} opiera głowę o Twoje ramię. 🤗❤️`;
        statDelta = { sympathy: 6, trust: 6, attachment: 8, attraction: 4 };
        happyDelta = 7;
        stressDelta = -9;
        warmthDelta = 10;
        moodDelta = 8;
        arousalDelta = 7;
      }
      break;
    case 'hair_stroke':
      reactionText = `Gładzisz czule ${profile.name} po włosach i policzku — mruczy cicho z błogiego relaksu i uśmiecha się sennie. 💆💕`;
      statDelta = { sympathy: 7, trust: 7, attachment: 8 };
      happyDelta = 7;
      stressDelta = -12;
      warmthDelta = 12;
      moodDelta = 9;
      arousalDelta = 9;
      break;
    case 'slow_dance':
      nextMode = isInCar ? 'in_car' : 'hugging';
      reactionText = `Obejmujecie się i kołyszecie w rytm wyimaginowanej muzyki — ${profile.name} opiera czoło o Twoje ramię: „Chciałabym, żeby ta chwila trwała wiecznie…” 💃✨`;
      statDelta = { attraction: 9, attachment: 11, sympathy: 8, commitment: 4 };
      happyDelta = 10;
      stressDelta = -13;
      warmthDelta = 14;
      moodDelta = 12;
      arousalDelta = 14;
      break;
    case 'shoulder_massage':
      reactionText = `Delikatnie masujesz spięte ramiona i kark ${profile.name} — od razu wzdycha z ulgą: „Masz cudowne dłonie, naprawdę…” 🙌✨`;
      statDelta = { trust: 8, sympathy: 7, attraction: 7, attachment: 6 };
      happyDelta = 8;
      stressDelta = -15;
      warmthDelta = 11;
      moodDelta = 10;
      arousalDelta = 11;
      break;
    case 'seduce_words': {
      const seduceLines = [
        `Nachylasz się do ucha ${profile.name} i szepczesz gorące, uwodzące wyznanie — aż drży od Twojego głosu i patrzy na Ciebie głodnym wzrokiem! 😈🔥`,
        `Patrzysz ${profile.name} głęboko w oczy i rzucasz zmysłową obietnicę dzisiejszej nocy — uśmiecha się zadziornie i przygryza wargę: „Pokaż mi to później…” 🔥`,
      ];
      reactionText = seduceLines[Math.floor(Math.random() * seduceLines.length)];
      statDelta = { attraction: 13, interest: 9, attachment: 7 };
      happyDelta = 9;
      stressDelta = -10;
      warmthDelta = 13;
      moodDelta = 11;
      arousalDelta = 24;
      break;
    }
    case 'waist_pull':
      if (!isCommitted && match.stats.attraction < 38 && match.stats.sympathy < 38) {
        accepted = false;
        reactionText = `${profile.name} uśmiecha się z dystansem: „Trochę wolniej, przystojniaku!”`;
      } else {
        nextMode = isInCar ? 'in_car' : 'hugging';
        reactionText = `Pewnym ruchem przyciągasz ${profile.name} za talię tuż do siebie — czujesz przyspieszony oddech i gorące spojrzenie z odległości kilku centymetrów! 🔥`;
        statDelta = { attraction: 12, attachment: 8, interest: 6 };
        happyDelta = 9;
        stressDelta = -10;
        warmthDelta = 13;
        moodDelta = 11;
        arousalDelta = 22;
      }
      break;
    case 'touch_leg':
      if (!isCommitted && match.stats.attraction < 42 && match.stats.trust < 36) {
        accepted = false;
        reactionText = `${profile.name} delikatnie odsuwa Twoją dłoń: „Ej, spokojnie — jeszcze trochę za wcześnie na taki dotyk.”`;
        statDelta = { trust: -2 };
      } else {
        nextMode = isInCar ? 'in_car' : prevComp.mode;
        reactionText = isInCar
          ? `Kładziesz dłoń na udzie podczas jazdy — ${profile.name} wstrzymuje oddech, uśmiecha się zadziornie i przysuwa się bliżej! 🔥🦵`
          : `Delikatnie dotykasz nogi i kładziesz dłoń na udzie — ${profile.name} patrzy na Ciebie gorącym wzrokiem. 🔥🦵`;
        statDelta = { attraction: 12, attachment: 8, sympathy: 3 };
        happyDelta = 8;
        stressDelta = -10;
        warmthDelta = 12;
        moodDelta = 10;
        arousalDelta = 24;
      }
      break;
    case 'touch_her':
      if (!isCommitted && match.stats.attraction < 40 && match.stats.sympathy < 38) {
        accepted = false;
        reactionText = `${profile.name} uśmiecha się nieśmiało: „Najpierw złapmy trochę więcej bliskości rozmową.”`;
      } else {
        nextMode = isInCar ? 'in_car' : 'hugging';
        reactionText = isInCar
          ? `Gładzisz delikatnie dłoń, ramię i talię na fotelu obok — ${profile.name} aż zamyka na chwilę oczy z przyjemności! ✨🔥`
          : `Czułym dotykiem przesuwasz dłonią po ramieniu i talii — ${profile.name} wtula się w Ciebie z przyspieszonym oddechem. ✨🔥`;
        statDelta = { attraction: 11, attachment: 9, sympathy: 5 };
        happyDelta = 8;
        stressDelta = -11;
        warmthDelta = 13;
        moodDelta = 11;
        arousalDelta = 21;
      }
      break;
    case 'caress':
      if (!isCommitted && match.stats.sympathy < 34) {
        accepted = false;
        reactionText = `${profile.name} lekko się peszy: „Jeszcze nie jestem gotowa na takie czułości.”`;
      } else {
        nextMode = isInCar ? 'in_car' : prevComp.mode;
        reactionText = `Delikatnie miziasz po policzku, włosach i karku — ${profile.name} mruczy z zachwytu i opiera głowę o Twoją dłoń. 💞🔥`;
        statDelta = { attraction: 10, attachment: 10, trust: 6, sympathy: 6 };
        happyDelta = 9;
        stressDelta = -12;
        warmthDelta = 14;
        moodDelta = 11;
        arousalDelta = 17;
      }
      break;
    case 'neck_kiss':
      if (!isCommitted && match.stats.attraction < 44 && match.stats.trust < 36) {
        accepted = false;
        reactionText = `${profile.name} lekko drży, ale uśmiecha się niepewnie: „Poczekaj jeszcze chwilę…”`;
      } else {
        nextMode = isInCar ? 'in_car' : 'hugging';
        reactionText = `Całujesz powoli szyję i obojczyk ${profile.name} — wyrywa się cichy jęk rozkoszy i dłonie zaciskają się na Twoich ramionach! 🫦🔥`;
        statDelta = { attraction: 14, attachment: 10, interest: 8 };
        happyDelta = 10;
        stressDelta = -13;
        warmthDelta = 15;
        moodDelta = 12;
        arousalDelta = 28;
      }
      break;
    case 'kiss_cheek':
      if (!isCommitted && match.stats.sympathy < 40 && match.stats.attraction < 40) {
        accepted = false;
        reactionText = `${profile.name} rumieni się i uśmiecha niepewnie: „Trochę za szybko, dajmy sobie chwilkę.”`;
      } else {
        nextMode = isInCar ? 'in_car' : prevComp.mode === 'holding_hands' ? 'holding_hands' : 'standing';
        reactionText = `Dajesz ${profile.name} delikatnego buziaka w policzek — od razu się rumieni i szeroko uśmiecha! 😘`;
        statDelta = { attraction: 7, sympathy: 5, attachment: 6 };
        happyDelta = 7;
        stressDelta = -6;
        warmthDelta = 8;
        moodDelta = 8;
        arousalDelta = 9;
      }
      break;
    case 'kiss':
      if (!isCommitted && (match.stats.attraction < 48 || match.stats.trust < 40)) {
        accepted = false;
        reactionText = `${profile.name} szczerze się uśmiecha: „Zostańmy na razie przy trzymaniu za rękę i buziaku w policzek.”`;
        statDelta = { trust: -2 };
      } else {
        nextMode = isInCar ? 'in_car' : 'hugging';
        reactionText = isInCar
          ? `${profile.name} nachyla się ku Tobie w kabinie auta i odwzajemnia długi, namiętny pocałunek! 💋🔥`
          : `${profile.name} patrzy Ci w oczy i odwzajemnia długi, romantyczny pocałunek! 💋❤️`;
        statDelta = { attraction: 11, attachment: 11, sympathy: 5, commitment: 4 };
        happyDelta = 10;
        stressDelta = -12;
        warmthDelta = 14;
        moodDelta = 12;
        arousalDelta = 20;
      }
      break;
    case 'passionate_kiss':
      if (!isCommitted && (match.stats.attraction < 50 || match.stats.trust < 42)) {
        accepted = false;
        reactionText = `${profile.name} uśmiecha się z lekkim rumieńcem: „Spokojnie, najpierw zwykły pocałunek!”`;
      } else {
        nextMode = isInCar ? 'in_car' : 'hugging';
        reactionText = `Namiętny, głęboki pocałunek zupełnie odbiera Wam obojgu dech — ${profile.name} aż miękną nogi i szepcze: „Jesteś niesamowity…” ❤️‍🔥💋`;
        statDelta = { attraction: 15, attachment: 13, sympathy: 6, commitment: 5 };
        happyDelta = 12;
        stressDelta = -15;
        warmthDelta = 16;
        moodDelta = 14;
        arousalDelta = 32;
      }
      break;
    case 'sensual_massage':
      nextMode = isInCar ? 'in_car' : 'hugging';
      reactionText = `Twoje dłonie powoli masują plecy i biodra ${profile.name} — skóra aż płonie od dotyku, a wzrok mówi wszystko: „Nie przestawaj…” 💫🔥`;
      statDelta = { attraction: 13, attachment: 11, trust: 7 };
      happyDelta = 11;
      stressDelta = -16;
      warmthDelta = 15;
      moodDelta = 13;
      arousalDelta = 29;
      break;
    case 'lap_tease':
      if (!isCommitted && match.stats.attraction < 48) {
        accepted = false;
        reactionText = `${profile.name} mruga zadziornie: „Oj, rozkręćmy najpierw chemię jeszcze odrobinę!”`;
      } else {
        nextMode = isInCar ? 'in_car' : 'hugging';
        reactionText = isInCar
          ? `${profile.name} nachyla się nad konsolą, przesuwa dłonią po Twojej klatce i uśmiecha się wyzywająco: „Zjedź na chwilę na bok…” 👠🔥`
          : `${profile.name} przyciska się do Ciebie całym ciałem i wodzi palcami po Twoim karku: „Czujesz to samo co ja?” 👠🔥`;
        statDelta = { attraction: 15, interest: 10, attachment: 9 };
        happyDelta = 11;
        stressDelta = -14;
        warmthDelta = 16;
        moodDelta = 13;
        arousalDelta = 34;
      }
      break;
    case 'intense_arousal': {
      nextMode = isInCar ? 'in_car' : 'hugging';
      const intenseWomanLines = [
        `${profile.name} drży lekko w Twoich ramionach i szepcze bez tchu: „Zrobiło mi się aż mokro w majtkach… czuję motylki w brzuchu, ale to jest niesamowicie przyjemne uczucie! 💦🔥”`,
        `${profile.name} zaciska dłoń na Twojej koszulce z wypiekami na twarzy: „Mam takie mocne motylki w brzuchu… zrobiło mi się mokro w majtkach, ale to jest tak przyjemne uczucie, że nie chcę przestawać! ❤️‍🔥💦”`,
        `${profile.name} zamyka oczy z błogim westchnieniem: „Całe ciało mi mrowi, aż zrobiło mi się mokro w majtkach… czuję ogromne motylki w brzuchu i to jest cudowne uczucie! 🔥💋”`,
      ];
      const intenseManLines = [
        `${profile.name} patrzy na Ciebie gorącym wzrokiem i szepcze cicho: „Czuję tak mocne motylki w brzuchu i dreszcze w całym ciele… to jest niezwykle przyjemne uczucie! 🔥❤️‍🔥”`,
        `${profile.name} przyciska Cię mocno do siebie z przyspieszonym oddechem: „Rozpaliłeś/aś mnie na maksa… mam takie motylki w brzuchu, ale to jest niesamowicie przyjemne uczucie! 🔥💦”`,
      ];
      const pool = profile.gender === 'man' ? intenseManLines : intenseWomanLines;
      reactionText = pool[Math.floor(Math.random() * pool.length)];
      statDelta = { attraction: 16, attachment: 13, interest: 11, sympathy: 6 };
      happyDelta = 15;
      stressDelta = -18;
      warmthDelta = 18;
      moodDelta = 15;
      arousalDelta = 55;
      break;
    }
    case 'walk_together':
      nextMode = isInCar ? 'in_car' : prevComp.mode === 'holding_hands' ? 'holding_hands' : 'walking';
      reactionText = isInCar
        ? `Przejażdżka razem w świetnym rytmie — rozmawiacie i śmiejecie się w drodze. 🚗`
        : `Idziecie razem na spokojny spacer — rozmawiacie, śmiejecie się i łapiecie świetny rytm. 🚶`;
      statDelta = { sympathy: 6, trust: 5, interest: 5, attachment: 5 };
      happyDelta = 5;
      stressDelta = -8;
      warmthDelta = 6;
      moodDelta = 6;
      arousalDelta = 2;
      break;
    case 'compliment': {
      const lines = [
        `${profile.name} aż się rozpromienia: „Jejku, to było przesłodkie! Dzięki, naprawdę poprawiłeś mi dzień.”`,
        `${profile.name} śmieje się i lekko rumieni: „Przestań, bo zaraz się zawstydzę! Dziękuję ❤️”`,
        `${profile.name} łapie Cię na sekundę za ramię: „Bardzo miło to słyszeć właśnie od Ciebie.”`,
      ];
      reactionText = lines[Math.floor(Math.random() * lines.length)];
      statDelta = { sympathy: 7, attraction: 6, interest: 4 };
      happyDelta = 4;
      stressDelta = -4;
      warmthDelta = 6;
      moodDelta = 7;
      arousalDelta = 4;
      break;
    }
    case 'couple_selfie':
      reactionText = isInCar
        ? `Robicie sobie razem świetne selfie w aucie! ${profile.name} przytula się do zdjęcia i śmieje z efektu. 🤳🚗`
        : `Robicie sobie razem świetne selfie! ${profile.name} przytula się do zdjęcia i śmieje z efektu. 🤳`;
      statDelta = { attachment: 7, sympathy: 5, commitment: 3 };
      happyDelta = 6;
      warmthDelta = 7;
      moodDelta = 6;
      arousalDelta = 2;
      break;
  }

  if (accepted && isSweet) {
    reactionText = maybeAppendCuteMessageSuffix(reactionText, profile, match, true);
  }

  const nextStats = applyStatDelta(match.stats, statDelta);
  const nextComp: DatingCompanionState = {
    ...prevComp,
    active: true,
    mode: nextMode,
    inVehicle: isInCar,
    lastActionLabel: spec.label,
    lastReactionText: reactionText,
    lastReactionAccepted: accepted,
    mood: clamp(prevComp.mood + (accepted ? moodDelta : -4), 0, 100),
    warmth: clamp(prevComp.warmth + (accepted ? warmthDelta : -2), 0, 100),
    animationToken: prevComp.animationToken + 1,
  };

  return {
    nextState: {
      ...save,
      currentTimeMinutes: (save.currentTimeMinutes + spec.durationMinutes) % 1440,
      happiness: clamp((save.happiness ?? 60) + (accepted ? happyDelta : -2), 0, 100),
      stress: clamp((save.stress ?? 20) + (accepted ? stressDelta : 2), 0, 100),
      arousalLevel: clamp((save.arousalLevel ?? 0) + (accepted ? arousalDelta : -5), 0, 100),
      datingPortal: {
        ...dp,
        activeCompanion: nextComp,
        matches: dp.matches.map((m) =>
          m.profileId === profileId
            ? {
                ...m,
                stats: nextStats,
                npcFeelsTowardPlayer: computeNpcFeels(profile, nextStats, m.argumentActive),
                playerPerspective: {
                  ...m.playerPerspective,
                  playerSympathy: clamp(m.playerPerspective.playerSympathy + (accepted ? 3 : 0), 0, 100),
                  playerInfatuation: clamp(m.playerPerspective.playerInfatuation + (accepted ? 4 : 0), 0, 100),
                },
                messages: [
                  ...m.messages.slice(-45),
                  {
                    id: `msg_rom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                    sender: 'system' as const,
                    text: `${spec.emoji} ${spec.label}: ${reactionText}`,
                    timeLabel: formatGameTime(save.currentTimeMinutes),
                    date: save.currentDate,
                  },
                ],
              }
            : m
        ),
      },
    },
    accepted,
    reactionText,
  };
}

