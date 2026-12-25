export type DatingTraitId =
  | 'uczciwa'
  | 'bez_nalogow'
  | 'bogata'
  | 'ambitna'
  | 'rodzinna'
  | 'aktywna'
  | 'spokojna'
  | 'niekarana';

export type DatingPersonalityTypeId =
  | 'submissive'
  | 'calm'
  | 'laid_back'
  | 'kind'
  | 'gold_digger'
  | 'jealous'
  | 'romantic'
  | 'shy'
  | 'dominant'
  | 'adventurous'
  | 'sarcastic'
  | 'traditional'
  | 'ambitious'
  | 'party';

export interface DatingPersonalitySpec {
  id: DatingPersonalityTypeId;
  emoji: string;
  label: string;
  shortDesc: string;
  numberTrustOffset: number; // negative = easier to get number, positive = harder
  jealousyRate: number; // multiplier
}

export const DATING_PERSONALITY_SPECS: readonly DatingPersonalitySpec[] = [
  { id: 'submissive', emoji: '🌸', label: 'Uległa/y', shortDesc: 'Ciepła/y, chętnie oddaje inicjatywę i szybko się dopasowuje', numberTrustOffset: -14, jealousyRate: 1.0 },
  { id: 'calm', emoji: '☕', label: 'Spokojna/y', shortDesc: 'Opanowana/y, bez dramatów, ceni ciszę i szczere rozmowy', numberTrustOffset: -4, jealousyRate: 0.7 },
  { id: 'laid_back', emoji: '😎', label: 'Luźna/y', shortDesc: 'Zero spięcia, dystans do świata i spontaniczne wyjścia', numberTrustOffset: -10, jealousyRate: 0.6 },
  { id: 'kind', emoji: '💛', label: 'Miła/y', shortDesc: 'Empatyczna/y, życzliwa/y i pomocna/y na co dzień', numberTrustOffset: -10, jealousyRate: 0.8 },
  { id: 'gold_digger', emoji: '💎', label: 'Patrzy na pieniądze', shortDesc: 'Priorytetem są auta, budżet, prezenty i wysoki status', numberTrustOffset: 10, jealousyRate: 1.1 },
  { id: 'jealous', emoji: '🔥', label: 'Zazdrosna/y', shortDesc: 'Mocno się angażuje, ale szybko reaguje zazdrością i chce uwagi', numberTrustOffset: -2, jealousyRate: 1.8 },
  { id: 'romantic', emoji: '🌹', label: 'Romantyczna/y', shortDesc: 'Kocha czułe słowa, zachody słońca, kolacje i gesty', numberTrustOffset: -6, jealousyRate: 1.1 },
  { id: 'shy', emoji: '🙈', label: 'Nieśmiała/y', shortDesc: 'Powściągliwa/y na starcie, ale bardzo oddana/y gdy zaufa', numberTrustOffset: 12, jealousyRate: 1.0 },
  { id: 'dominant', emoji: '👑', label: 'Dominująca/y', shortDesc: 'Pewna/y siebie, lubi rządzić planem i konkretną rozmowę', numberTrustOffset: 4, jealousyRate: 1.2 },
  { id: 'adventurous', emoji: '🏔️', label: 'Szalona/y', shortDesc: 'Lubi adrenalinę, podróże, nocną jazdę i ryzyko', numberTrustOffset: -6, jealousyRate: 0.8 },
  { id: 'sarcastic', emoji: '😏', label: 'Sarkastyczna/y', shortDesc: 'Cięty humor, droczy się i sprawdza Twoje nerwy', numberTrustOffset: 10, jealousyRate: 0.9 },
  { id: 'traditional', emoji: '🏡', label: 'Rodzinna/y', shortDesc: 'Stawia na wierność, kulturę osobistą i stały związek', numberTrustOffset: 2, jealousyRate: 1.0 },
  { id: 'ambitious', emoji: '📈', label: 'Ambitna/y', shortDesc: 'Skupiona/y na karierze, biznesie i ludziach z celem', numberTrustOffset: 6, jealousyRate: 0.9 },
  { id: 'party', emoji: '🎉', label: 'Imprezowa/y', shortDesc: 'Kluby, koncerty, energia i znajomi do białego rana', numberTrustOffset: -12, jealousyRate: 0.9 },
] as const;

export interface DatingTraitSpec {
  id: DatingTraitId;
  label: string;
  shortDesc: string;
}

export const DATING_TRAIT_SPECS: readonly DatingTraitSpec[] = [
  {
    id: 'uczciwa',
    label: 'Uczciwość',
    shortDesc: 'Szczerość, lojalność, dotrzymywanie słowa bez gierek',
  },
  {
    id: 'bez_nalogow',
    label: 'Bez nałogów',
    shortDesc: 'Zero papierosów, używek i problemów z alkoholem',
  },
  {
    id: 'bogata',
    label: 'Wysoki status',
    shortDesc: 'Niezależność finansowa, własny biznes lub duży kapitał',
  },
  {
    id: 'ambitna',
    label: 'Ambicja',
    shortDesc: 'Rozwój kariery, studia lub własne projekty',
  },
  {
    id: 'rodzinna',
    label: 'Rodzinność',
    shortDesc: 'Szuka spokojnej, stałej i ciepłej relacji',
  },
  {
    id: 'aktywna',
    label: 'Aktywny tryb życia',
    shortDesc: 'Sport, podróże, siłownia i ruch na co dzień',
  },
  {
    id: 'spokojna',
    label: 'Spokojny charakter',
    shortDesc: 'Lubi książki, kawę, filmy i wieczory bez zgiełku',
  },
  {
    id: 'niekarana',
    label: 'Czysta kartoteka',
    shortDesc: 'Poukładane życie bez konfliktów z prawem',
  },
] as const;

export const DATING_MIN_AGE = 18;
export const DATING_MAX_AGE = 60;

export type DatingGender = 'woman' | 'man' | 'other';
export type DatingSeekingGender = 'women' | 'men' | 'any';
export type DatingGoalId = 'friends' | 'acquaintance' | 'relationship' | 'dating' | 'casual';
export type DatingLookingFor = 'serious' | 'casual' | 'coffee' | 'friends';

export type DatingRelationshipStatusId =
  | 'single'
  | 'open'
  | 'after_breakup'
  | 'career_focused'
  | 'looking_seriously';

export const DATING_GOAL_SPECS: ReadonlyArray<{
  id: DatingGoalId;
  label: string;
  shortLabel: string;
  legacyLookingFor: DatingLookingFor;
}> = [
  { id: 'relationship', label: 'Stały związek', shortLabel: 'Związek', legacyLookingFor: 'serious' },
  { id: 'dating', label: 'Randki i poznawanie się', shortLabel: 'Randki', legacyLookingFor: 'coffee' },
  { id: 'acquaintance', label: 'Nowe znajomości', shortLabel: 'Znajomość', legacyLookingFor: 'coffee' },
  { id: 'friends', label: 'Przyjaźń', shortLabel: 'Przyjaźń', legacyLookingFor: 'friends' },
  { id: 'casual', label: 'Luźna relacja', shortLabel: 'Luźna relacja', legacyLookingFor: 'casual' },
] as const;

export const DATING_STATUS_SPECS: ReadonlyArray<{
  id: DatingRelationshipStatusId;
  label: string;
}> = [
  { id: 'single', label: 'Wolny / Singiel' },
  { id: 'looking_seriously', label: 'Szuka poważnej relacji' },
  { id: 'open', label: 'Otwarty na nowe znajomości' },
  { id: 'after_breakup', label: 'Po rozstaniu — powoli poznaje ludzi' },
  { id: 'career_focused', label: 'Skupiony na karierze i pasjach' },
] as const;

export type DatingPhotoCategoryId =
  | 'selfie_portrait'
  | 'fashion_style'
  | 'vehicles'
  | 'home_interiors'
  | 'travel_vacation'
  | 'fitness_hobby'
  | 'pets_food_party'
  | 'friends_daily'
  | 'luxury_achievements';

export const DATING_PHOTO_CATEGORIES: ReadonlyArray<{
  id: DatingPhotoCategoryId;
  label: string;
  shortLabel: string;
}> = [
  { id: 'selfie_portrait', label: 'Selfie, twarz, portret i sylwetka', shortLabel: 'Portret / Selfie' },
  { id: 'fashion_style', label: 'Ubrania, styl i wygląd', shortLabel: 'Styl i wygląd' },
  { id: 'vehicles', label: 'Samochody, motocykle i pojazdy sportowe', shortLabel: 'Motoryzacja' },
  { id: 'home_interiors', label: 'Dom, mieszkanie i wnętrza', shortLabel: 'Dom i wnętrza' },
  { id: 'travel_vacation', label: 'Wakacje, plaża, góry i podróże', shortLabel: 'Podróże' },
  { id: 'fitness_hobby', label: 'Siłownia, sport i hobby', shortLabel: 'Sport i hobby' },
  { id: 'pets_food_party', label: 'Zwierzęta, jedzenie i imprezy', shortLabel: 'Jedzenie / Imprezy' },
  { id: 'friends_daily', label: 'Znajomi, rodzina i codzienne życie', shortLabel: 'Codzienne życie' },
  { id: 'luxury_achievements', label: 'Luksusowy styl życia i osiągnięcia', shortLabel: 'Luksus i sukces' },
] as const;

export type DatingPhotoVisibility = 'public' | 'matches_only' | 'private';

export interface DatingProfilePhoto {
  id: string;
  dataUrl: string;
  title: string;
  categories: DatingPhotoCategoryId[];
  description: string;
  visibility: DatingPhotoVisibility;
  isMain: boolean;
  source: 'gallery' | 'upload' | 'game_car' | 'game_home' | 'game_lifestyle' | 'preset';
  metaTag?: string;
  carId?: string;
  propertyId?: string;
  createdDate: string;
}

export interface DatingAvatarPalette {
  bgFrom: string;
  bgTo: string;
  hair: string;
  skin: string;
  outfit: string;
  accent: string;
  hairStyle: 'long' | 'bob' | 'ponytail' | 'wavy' | 'short' | 'quiff' | 'buzz';
  glasses?: 'none' | 'classic' | 'sunglasses';
  beard?: 'none' | 'stubble' | 'full';
}

export type DatingPlayerHairStyle = 'short' | 'quiff' | 'buzz' | 'long' | 'wavy';
export type DatingPlayerOutfitStyle = 'tshirt' | 'hoodie' | 'shirt' | 'jacket';
export type DatingPlayerGlassesStyle = 'none' | 'classic' | 'sunglasses';
export type DatingPlayerBeardStyle = 'none' | 'stubble' | 'full';
export type DatingPlayerSmokingHabit = 'zero' | 'occasional' | 'party';
export type DatingPlayerDrinkingHabit = 'zero' | 'occasional' | 'social';
export type DatingPlayerApproach = 'direct' | 'calm' | 'spontaneous';

export interface DatingPlayerAvatarStyle {
  bgFrom: string;
  bgTo: string;
  hair: string;
  skin: string;
  outfit: string;
  accent: string;
  hairStyle: DatingPlayerHairStyle;
  outfitStyle: DatingPlayerOutfitStyle;
  glasses: DatingPlayerGlassesStyle;
  beard: DatingPlayerBeardStyle;
}

export interface DatingPlayerProfile {
  isActive: boolean;
  gender: DatingGender;
  seekingGender: DatingSeekingGender;
  displayName: string;
  age: number;
  city: string;
  headline: string;
  relationshipStatus: DatingRelationshipStatusId;
  goal: DatingGoalId;
  bio: string;
  lookingFor: DatingLookingFor;
  smokingHabit: DatingPlayerSmokingHabit;
  drinkingHabit: DatingPlayerDrinkingHabit;
  honestyApproach: DatingPlayerApproach;
  interests: string[];
  promptQuestion: string;
  promptAnswer: string;
  showCity: boolean;
  showHeadline: boolean;
  showAge: boolean;
  showWealthBadge: boolean;
  showCarShowcase: boolean;
  showHomeShowcase: boolean;
  showAchievements: boolean;
  photos: DatingProfilePhoto[];
  avatar: DatingPlayerAvatarStyle;
}

export type DatingPlayerFeelingId =
  | 'ideal'
  | 'very_attractive'
  | 'interesting'
  | 'nice'
  | 'ordinary'
  | 'not_my_type'
  | 'no_interest'
  | 'crush'
  | 'in_love';

export const DATING_PLAYER_FEELINGS: ReadonlyArray<{
  id: DatingPlayerFeelingId;
  label: string;
  description: string;
  tone: 'romantic' | 'warm' | 'neutral' | 'cool';
}> = [
  { id: 'ideal', label: 'Ideał', description: 'Wszystko w niej/nim do Ciebie trafia', tone: 'romantic' },
  { id: 'very_attractive', label: 'Bardzo atrakcyjna/y', description: 'Robi na Tobie ogromne wrażenie', tone: 'romantic' },
  { id: 'crush', label: 'Zauroczenie', description: 'Motyle w brzuchu, zarumienienie, przyspieszone bicie serca', tone: 'romantic' },
  { id: 'in_love', label: 'Zakochanie', description: 'Silne przywiązanie emocjonalne i prawdziwe uczucie', tone: 'romantic' },
  { id: 'interesting', label: 'Interesująca/y', description: 'Ciekawi Cię jej/jego historia i charakter', tone: 'warm' },
  { id: 'nice', label: 'Sympatyczna/y', description: 'Miła energia i dobry kontakt', tone: 'warm' },
  { id: 'ordinary', label: 'Zwyczajna/y', description: 'W porządku, ale bez wielkiego szału', tone: 'neutral' },
  { id: 'not_my_type', label: 'Nie w moim typie', description: 'To nie jest styl ani energia dla Ciebie', tone: 'cool' },
  { id: 'no_interest', label: 'Brak zainteresowania', description: 'Nie czujesz chemii ani chęci na więcej', tone: 'cool' },
] as const;

export type DatingNpcIntentionId =
  | 'true_love'
  | 'friendship'
  | 'casual'
  | 'character_focused'
  | 'looks_focused'
  | 'money_luxury'
  | 'rich_partner'
  | 'status_popularity'
  | 'not_interested'
  | 'hiding_intentions';

export const DATING_NPC_INTENTION_SPECS: ReadonlyArray<{
  id: DatingNpcIntentionId;
  label: string;
  hint: string;
}> = [
  { id: 'true_love', label: 'Szuka prawdziwej miłości', hint: 'Zależy jej/jemu na głębokiej, wiernej relacji' },
  { id: 'friendship', label: 'Chce przyjaźni lub znajomości', hint: 'Traktuje Cię przede wszystkim jak dobrą znajomość' },
  { id: 'casual', label: 'Szuka niezobowiązującej relacji', hint: 'Bez presji na etykiety i poważne deklaracje' },
  { id: 'character_focused', label: 'Zainteresowana/y charakterem', hint: 'Patrzy głównie na rozmowę, szczerość i zachowanie' },
  { id: 'looks_focused', label: 'Zainteresowana/y wyglądem', hint: 'Mocno reaguje na styl, zadbanie i fizyczną atrakcyjność' },
  { id: 'money_luxury', label: 'Interesuje się pieniędzmi i luksusem', hint: 'Zwraca uwagę na drogie auta, styl życia i konto' },
  { id: 'rich_partner', label: 'Szuka bogatego partnera', hint: 'Oczekuje wysokiego poziomu materialnego i komfortu' },
  { id: 'status_popularity', label: 'Zainteresowana/y popularnością i statusem', hint: 'Kręci ją/go prestiż, rozpoznawalność i pozycja' },
  { id: 'not_interested', label: 'Nie jest zainteresowana/y graczem', hint: 'Dystans lub brak chemii z jej/jego strony' },
  { id: 'hiding_intentions', label: 'Ukrywa swoje prawdziwe zamiary', hint: 'Mówi jedno, a za kulisami kalkuluje po swojemu' },
] as const;

export type DatingNpcWealthPreference =
  | 'luxury_seeker'
  | 'status_curious'
  | 'balanced'
  | 'character_first'
  | 'indifferent';

export type DatingNpcChatStyle =
  | 'warm'
  | 'flirty'
  | 'dry'
  | 'chaotic'
  | 'intellectual'
  | 'luxury';

export interface DatingNpcScheduleSlot {
  startHour: number;
  endHour: number;
  activity: string;
  locationZone: 'home' | 'work' | 'gym' | 'cafe' | 'park' | 'club' | 'city';
  availableForChat: boolean;
}

export interface DatingNpcPhoto {
  id: string;
  url?: string;
  category: DatingPhotoCategoryId;
  caption: string;
  sceneTheme:
    | 'portrait'
    | 'car'
    | 'apartment'
    | 'cafe'
    | 'gym'
    | 'vacation'
    | 'nightlife'
    | 'pet'
    | 'work';
  isCustom?: boolean;
  isMain?: boolean;
  createdDate?: string;
}

export interface DatingChatStepOption {
  id: string;
  label: string;
  playerText: string;
  girlReply: string;
  positive: boolean;
}

export interface DatingProfile {
  id: string;
  gender: 'woman' | 'man';
  name: string;
  age: number;
  city: string;
  job: string;
  lifeSituation: string;
  personality: string;
  personalityType?: DatingPersonalityTypeId;
  partnerRequirements: string;
  goal: DatingGoalId;
  bio: string;
  honestyLabel: string;
  addictionLabel: string;
  wealthLabel: string;
  traits: DatingTraitId[];
  interests: string[];
  likesPlayerBack: boolean;
  wealthPreference: DatingNpcWealthPreference;
  luxuryUnlockMinCarPln?: number;
  luxuryUnlockMinWealthPln?: number;
  chatStyle: DatingNpcChatStyle;
  trueIntentions: DatingNpcIntentionId[];
  hiddenAgendaNote: string;
  intentClues: [string, string, string];
  schedule: DatingNpcScheduleSlot[];
  lifeEventsPool: string[];
  photos: DatingNpcPhoto[];
  phoneNumber: string;
  mapHangoutZone: 'park' | 'cafe' | 'marina' | 'club' | 'downtown';
  openerMessage: string;
  avatarPalette: DatingAvatarPalette;
  chatSteps: [
    DatingChatStepOption[],
    DatingChatStepOption[],
    DatingChatStepOption[],
  ];
}

export interface DatingChatMessage {
  id: string;
  sender: 'player' | 'girl' | 'system';
  text: string;
  timeLabel: string;
  date?: string;
  attachmentPhotoUrl?: string;
  attachmentLabel?: string;
  statusNote?: string;
}

export interface DatingRelationshipStats {
  sympathy: number;
  trust: number;
  attraction: number;
  interest: number;
  commitment: number;
  jealousy: number;
  attachment: number;
}

export interface DatingPlayerPerspective {
  feeling: DatingPlayerFeelingId;
  playerAttraction: number;
  playerSympathy: number;
  playerInfatuation: number;
  characterMatch: number;
  personalNote?: string;
}

export type DatingRelationshipStage =
  | 'none'
  | 'talking'
  | 'acquaintance'
  | 'dating'
  | 'relationship'
  | 'engaged'
  | 'cohabiting'
  | 'married'
  | 'friendship'
  | 'casual'
  | 'broken_up';

export type DatingDateTypeId = 'coffee' | 'walk' | 'dinner' | 'cinema' | 'car_ride';

export interface DatingPendingReply {
  dueDate: string;
  dueMinute: number;
  playerMessageText: string;
  replyText: string;
  willIgnore: boolean;
  topicTag: string;
  statDelta: Partial<DatingRelationshipStats>;
  perspectiveDelta?: Partial<Pick<DatingPlayerPerspective, 'playerAttraction' | 'playerSympathy' | 'playerInfatuation' | 'characterMatch'>>;
  revealClue?: boolean;
}

export interface DatingMatchRecord {
  profileId: string;
  matchedDate: string;
  unread: boolean;
  chatStep: number;
  positiveScore: number;
  outcomeLabel?: string;
  messages: DatingChatMessage[];
  stats: DatingRelationshipStats;
  playerPerspective: DatingPlayerPerspective;
  stage: DatingRelationshipStage;
  discoveredIntentLevel: number; // 0..3
  discoveredIntentClues: string[];
  npcFeelsTowardPlayer: 'interested' | 'curious' | 'guarded' | 'annoyed' | 'uninterested' | 'in_love';
  phoneNumberExchanged: boolean;
  phoneNumber: string;
  blocked: boolean;
  conversationDeleted?: boolean;
  pendingReply?: DatingPendingReply | null;
  ignoredStreak: number;
  argumentActive: boolean;
  argumentReason?: string;
  datesCompleted: number;
  lastDateType?: DatingDateTypeId;
  lastInteractionDate?: string;
  lastMessageMinute?: number;
  cohabitingPropertyId?: string | null;
  marriedDate?: string | null;
  weddingType?: DatingWeddingTypeId | null;
  sharedAssetsTransferred?: boolean;
  lastWealthShownPln?: number;
  shownCarNames?: string[];
  shownHomeName?: string;
  npcLifeEventCurrent?: string;
  pendingDateInvite?: DatingPendingDateInvite | null;
  pendingMaterialWish?: DatingMaterialWish | null;
}

export interface DatingMaterialWish {
  id: string;
  emoji: string;
  label: string;
  category: 'gift' | 'shopping' | 'luxury_date' | 'transfer';
  costPln: number;
  seductivePitch: string;
  createdDate: string;
}

export interface DatingPendingDateInvite {
  id: string;
  initiator: 'npc' | 'player';
  channel: 'call' | 'sms' | 'blisko';
  dateType: DatingDateTypeId;
  message: string;
  createdDate: string;
  createdTimeLabel: string;
}

export interface DatingWhoLikesMePrefs {
  enabled: boolean;
  seekingGender: DatingSeekingGender;
  minAge: number;
  maxAge: number;
  preferredInterests: string[];
  preferredPersonalities: DatingPersonalityTypeId[];
  preferredTraits: DatingTraitId[];
  cityHint: string;
}

export interface DatingPortalFilters {
  seekingGender: DatingSeekingGender;
  goalFilter: DatingGoalId | 'all';
  minAge: number;
  maxAge: number;
  requiredTraits: DatingTraitId[];
  cityQuery: string;
}

export interface DatingNotificationItem {
  id: string;
  profileId?: string;
  profileName?: string;
  type:
    | 'like_received'
    | 'match'
    | 'message'
    | 'date_invite'
    | 'jealousy'
    | 'argument'
    | 'life_event'
    | 'number_shared'
    | 'breakup';
  title: string;
  body: string;
  date: string;
  timeLabel: string;
  unread: boolean;
}

export type DatingHomeRoomId = 'salon' | 'kuchnia' | 'sypialnia';

export type DatingHomeActionId =
  | 'hold_hands'
  | 'watch_tv'
  | 'sofa_talk'
  | 'hug_kiss'
  | 'cook_eat'
  | 'massage_romance'
  | 'sleep_together'
  | 'seductive_tease'
  | 'intense_arousal_home'
  | 'adult_intimacy';

export interface DatingHomeVisitState {
  active: boolean;
  profileId: string;
  startedDate: string;
  currentRoom: DatingHomeRoomId;
  currentActivityLabel: string;
  partnerMood: number;
  consentWarmth: number;
  lastReactionText: string;
  lastReactionAccepted: boolean;
  animationToken: number;
  activityHistory: string[];
}

export type DatingCompanionMode = 'standing' | 'walking' | 'holding_hands' | 'hugging' | 'in_car';

export type DatingRomanticActionCategory = 'sweet' | 'pleasant' | 'sexy' | 'intense' | 'system';

export type DatingRomanticActionId =
  | 'nice_talk'
  | 'compliment'
  | 'pet_names'
  | 'sweet_gaze'
  | 'forehead_kiss'
  | 'hand_kiss'
  | 'whisper_sweet'
  | 'give_jacket'
  | 'carry_arms'
  | 'hold_hands'
  | 'release_hands'
  | 'hug'
  | 'hair_stroke'
  | 'slow_dance'
  | 'shoulder_massage'
  | 'touch_leg'
  | 'touch_her'
  | 'caress'
  | 'kiss_cheek'
  | 'kiss'
  | 'seduce_words'
  | 'waist_pull'
  | 'neck_kiss'
  | 'passionate_kiss'
  | 'sensual_massage'
  | 'lap_tease'
  | 'intense_arousal'
  | 'walk_together'
  | 'couple_selfie'
  | 'end_meetup';

export interface DatingCompanionState {
  active: boolean;
  profileId: string;
  mode: DatingCompanionMode;
  inVehicle?: boolean;
  vehicleCarId?: string | null;
  startedDate: string;
  lastActionLabel: string;
  lastReactionText: string;
  lastReactionAccepted: boolean;
  mood: number;
  warmth: number;
  animationToken: number;
}

export type DatingWeddingTypeId = 'civil' | 'church_classic' | 'luxury_resort';

export type DatingChildCareActionId =
  | 'feed'
  | 'hygiene'
  | 'play'
  | 'read_study'
  | 'walk_park'
  | 'doctor'
  | 'buy_gift'
  | 'celebrate_birthday';

export interface DatingPregnancyState {
  active: boolean;
  parentProfileId: string;
  parentName: string;
  startedDate: string;
  week: number; // 1..36 (birth at 36)
  babyGender: 'boy' | 'girl';
  doctorVisits: number;
  lastCheckupDate?: string;
}

export interface DatingChildRecord {
  id: string;
  name: string;
  gender: 'boy' | 'girl';
  birthDate: string;
  parentProfileId: string;
  parentName: string;
  ageYears: number;
  ageMonths: number;
  health: number;
  happiness: number;
  hunger: number; // 100 = full, 0 = hungry
  bond: number;
  education: number;
  lastCareDate?: string;
  lastCareNote?: string;
}

export interface DatingPartnerAssetsSpec {
  housing?: {
    propertyId: string;
    ownershipType: 'owned' | 'rent';
    label: string;
    rentMonthlyPln?: number;
    valuePln?: number;
  };
  car?: {
    brand: string;
    modelName: string;
    year: number;
    hp: number;
    valuePln: number;
    bodyLabel: string;
    fuelType: 'benzyna' | 'diesel' | 'hybryda' | 'elektryk';
    plateNumber: string;
    colorHex: string;
  };
}

export interface DatingPortalSettings {
  notifyLikes: boolean;
  notifyMessages: boolean;
  notifyJealousy: boolean;
  showOnlineStatus: boolean;
  allowMaterialReact: boolean;
  autoNpcInitiatives: boolean;
}

export interface DatingPortalState {
  filters: DatingPortalFilters;
  extraSeed: number;
  likedIds: string[];
  passedIds: string[];
  incomingLikeIds: string[];
  matches: DatingMatchRecord[];
  lastMatchBannerProfileId: string | null;
  playerProfile: DatingPlayerProfile;
  notifications: DatingNotificationItem[];
  settings: DatingPortalSettings;
  activeHomeVisit?: DatingHomeVisitState | null;
  activeCompanion?: DatingCompanionState | null;
  lastDismissedCompanion?: {
    profileId: string;
    dismissedDate: string;
    dismissedTimeMinutes: number;
  } | null;
  customNpcPhotos?: Record<string, DatingNpcPhoto[]>;
  pregnancy?: DatingPregnancyState | null;
  children?: DatingChildRecord[];
  lastSimMinuteStamp?: string;
  lastAutonomousLikeDate?: string;
  whoLikesMe?: DatingWhoLikesMePrefs;
}

export type DatingTabId =
  | 'discover'
  | 'likes'
  | 'matches'
  | 'messages'
  | 'profile'
  | 'notifications'
  | 'contacts'
  | 'settings';
