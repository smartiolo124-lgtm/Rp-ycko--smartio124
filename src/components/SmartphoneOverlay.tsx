import React, { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  BatteryWarning,
  BriefcaseBusiness,
  Building2,
  Calculator,
  Camera,
  CandlestickChart,
  Car,
  ChevronLeft,
  CloudSun,
  Dices,
  Globe,
  GripHorizontal,
  Heart,
  HeartPulse,
  Home,
  Image,
  KeyRound,
  Landmark,
  Lock,
  Maximize2,
  MessageCircle,
  Minimize2,
  Newspaper,
  NotebookPen,
  Phone,
  Pill,
  Plug,
  Radio,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Signal,
  Smartphone,
  Store,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { formatGameTime, formatPLN, formatShortDatePL } from '../game/catalog';
import { OlxCarListing } from '../game/cars';
import {
  computeBreathalyzerPromile,
  getActivePhoneRecord,
  getEffectivePhoneChargeSource,
  getPendingCourtCases,
  getPlayerLocationZone,
  getUnpaidCourtFines,
  getUnreadSmugglingOffersCount,
  isPhoneConfiscatedInPrison,
  setPhoneChargingState,
} from '../game/engine';
import { getIntoxicationBadge } from '../game/realEstate';
import {
  computeSubstanceVisuals,
  getActiveSubstanceHudBadge,
} from '../game/substances';
import {
  formatPhoneBatteryMinutes,
  formatPhoneChargeGameTime,
  getPhoneById,
  getPhoneColorById,
  getPhoneScaleFactor,
} from '../game/phones';
import { ThemeId } from '../game/theme';
import { SaveGame } from '../game/types';
import {
  getPlayerElectronics,
  getPlayerPowerBankMaxCapacityPct,
  usePortablePowerBank,
} from '../game/mallAndWardrobe';
import { getUnreadBankAmlCount } from '../game/bankAmlSystem';
import { PhoneBankApp } from './phone/PhoneBankApp';
import { PhoneBrowserShowroomApp, PhoneOlxApp } from './phone/PhoneCarsApps';
import { PhoneCommsApp, ActiveContactTarget } from './phone/PhoneCommsApp';
import { PhoneEncryptedChatApp } from './phone/PhoneEncryptedChatApp';
import { PhoneInstagramApp } from './phone/PhoneInstagramApp';
import { PhoneCameraApp } from './phone/PhoneCameraApp';
import { PhoneMObywatelApp } from './phone/PhoneMObywatelApp';
import { PhoneHealthApp } from './phone/PhoneHealthApp';
import { PhoneSubstancesApp } from './phone/PhoneSubstancesApp';
import { getHealthAndWelfareState } from '../game/healthWelfare';
import { MORD_APP_ICON_SRC, PhoneMordApp } from './phone/PhoneMordApp';
import { PhoneMSadApp } from './phone/PhoneMSadApp';
import { getUnreadMordNotificationsCount } from '../game/mordSystem';
import { PhoneMyVehiclesApp } from './phone/PhoneMyVehiclesApp';
import { PhoneSettingsApp } from './phone/PhoneSettingsApp';
import { PhoneUberFoodApp } from './phone/PhoneUberFoodApp';
import { resolvePhoneWallpaper } from './phone/phoneWallpapers';
import {
  PhoneCalculatorApp,
  PhoneGalleryApp,
  PhoneNewsApp,
  PhoneNotesApp,
  PhoneRadioApp,
  PhoneStoreApp,
  PhoneWeatherApp,
} from './phone/PhoneUtilitiesApps';
import { CasinoView } from './CasinoView';
import { TradingView } from './TradingView';
import { StolenVictimPhoneModal } from './StolenVictimPhoneModal';
import { PhoneUberDriverApp } from './phone/PhoneUberDriverApp';
import { PhoneDatingPortalApp } from './phone/PhoneDatingPortalApp';
import { getUnreadDatingMatchesCount } from '../game/datingPortal';
import { CarRentalHostModal } from './CarRentalHostModal';
import { ensureP2PRentalState } from '../game/p2pCarRentalEngine';
import { PhonePlayStoreApp, PlayStoreAppEntry } from './phone/PhonePlayStoreApp';
import { PhonePropertiesApp } from './phone/PhonePropertiesApp';
import { PhoneMyCompanyApp } from './phone/PhoneMyCompanyApp';
import { getBusinessObligationsSummary } from '../game/businessCompliance';
import { computePsychoactiveSceneFx } from '../game/psychoactiveVisuals';
import { PsychoactiveSceneFxLayer } from './PsychoactiveSceneFxLayer';
import { VISION_CAPTION_BY_STYLE } from './psychoactiveVisionsRenderer';

export type PhoneAppId =
  | 'home'
  | 'bank'
  | 'mobywatel'
  | 'mord'
  | 'msad'
  | 'health'
  | 'substances'
  | 'trading'
  | 'casino'
  | 'phone'
  | 'messages'
  | 'encrypted_chat'
  | 'browser'
  | 'olx'
  | 'my_vehicles'
  | 'autoshare'
  | 'properties'
  | 'my_company'
  | 'store'
  | 'weather'
  | 'calculator'
  | 'radio'
  | 'notes'
  | 'gallery'
  | 'camera'
  | 'instagram'
  | 'dating'
  | 'uber'
  | 'uberfood'
  | 'news'
  | 'settings'
  | 'playstore';

interface SmartphoneOverlayProps {
  save: SaveGame;
  theme: ThemeId;
  onChangeTheme: (next: ThemeId) => void;
  isOpen: boolean;
  isMinimized: boolean;
  isConfiscatedInPrison?: boolean;
  requestedApp: PhoneAppId | null;
  onToggleOpen: (open: boolean) => void;
  onToggleMinimized: (minimized: boolean) => void;
  onClearRequestedApp: () => void;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceTime?: (days: number, label: string) => void;
  onInspectOlxIn3D: (listing: OlxCarListing) => void;
  onOpenShowroomConfigurator: (modelId: string) => void;
  onOpenHealthPanel?: () => void;
}

const APP_GRID: Array<{
  id: PhoneAppId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tileBg: string;
}> = [
  { id: 'bank', label: 'mBank', icon: Landmark, tileBg: 'bg-white text-slate-900' },
  { id: 'mobywatel', label: 'mObywatel', icon: ShieldCheck, tileBg: 'bg-white text-[#dc143c]' },
  { id: 'mord', label: 'MORD', icon: Car, tileBg: 'bg-[#0d3b8e] text-white' },
  { id: 'msad', label: 'mSĄD', icon: Scale, tileBg: 'bg-[#0d1b3e] text-[#eab308] border border-[#eab308]/45' },
  {
    id: 'health',
    label: 'Zdrowie',
    icon: HeartPulse,
    tileBg: 'bg-gradient-to-br from-teal-600 to-emerald-700 text-white border border-emerald-400/40',
  },
  {
    id: 'substances',
    label: 'Substancje',
    icon: Pill,
    tileBg: 'bg-gradient-to-br from-slate-800 to-rose-900 text-rose-200 border border-rose-500/40',
  },
  {
    id: 'trading',
    label: 'Trading',
    icon: CandlestickChart,
    tileBg: 'bg-gradient-to-br from-[#0f172a] to-[#059669] text-emerald-300 border border-emerald-400/40',
  },
  {
    id: 'casino',
    label: 'Kasyno',
    icon: Dices,
    tileBg: 'bg-gradient-to-br from-[#111827] to-[#1e1b4b] text-[#facc15] border border-[#facc15]/50',
  },
  { id: 'phone', label: 'Telefon', icon: Phone, tileBg: 'bg-green-600 text-white' },
  { id: 'messages', label: 'Czaty AI', icon: MessageCircle, tileBg: 'bg-sky-600 text-white' },
  {
    id: 'encrypted_chat',
    label: 'Szyfrowany',
    icon: Lock,
    tileBg: 'bg-gradient-to-br from-[#064e3b] to-[#022c22] text-emerald-300 border border-emerald-400/50',
  },
  { id: 'olx', label: 'OLX', icon: ShoppingBag, tileBg: 'bg-teal-700 text-white' },
  {
    id: 'my_vehicles',
    label: 'Moje Pojazdy',
    icon: Car,
    tileBg: 'bg-gradient-to-br from-sky-600 to-blue-800 text-white border border-sky-400/40',
  },
  {
    id: 'autoshare',
    label: 'AutoShare',
    icon: KeyRound,
    tileBg: 'bg-gradient-to-br from-emerald-600 to-teal-800 text-white border border-emerald-400/40',
  },
  {
    id: 'properties',
    label: 'Nieruchomości',
    icon: Building2,
    tileBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-slate-950 border border-amber-300/60',
  },
  {
    id: 'my_company',
    label: 'Moja Firma',
    icon: BriefcaseBusiness,
    tileBg: 'bg-gradient-to-br from-emerald-600 to-teal-900 text-white border border-emerald-400/45',
  },
  {
    id: 'uber',
    label: 'Uber',
    icon: Car,
    tileBg: 'bg-[#09090b] text-white border border-white/30 font-black',
  },
  {
    id: 'uberfood',
    label: 'UberFood',
    icon: UtensilsCrossed,
    tileBg: 'bg-gradient-to-br from-[#059669] to-[#064e3b] text-emerald-200 border border-emerald-400/50',
  },
  { id: 'browser', label: 'Internet', icon: Globe, tileBg: 'bg-blue-600 text-white' },
  { id: 'store', label: 'Sklep GSM', icon: Store, tileBg: 'bg-amber-600 text-white' },
  { id: 'weather', label: 'Pogoda', icon: CloudSun, tileBg: 'bg-blue-500 text-white' },
  { id: 'calculator', label: 'Kalkulator', icon: Calculator, tileBg: 'bg-slate-700 text-white' },
  { id: 'radio', label: 'Radio', icon: Radio, tileBg: 'bg-rose-600 text-white' },
  { id: 'notes', label: 'Notatki', icon: NotebookPen, tileBg: 'bg-yellow-500 text-slate-950' },
  { id: 'gallery', label: 'Galeria', icon: Image, tileBg: 'bg-violet-600 text-white' },
  {
    id: 'camera',
    label: 'Aparat',
    icon: Camera,
    tileBg: 'bg-gradient-to-br from-slate-800 to-slate-950 text-amber-300 border border-amber-400/45',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    icon: Camera,
    tileBg: 'bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white',
  },
  {
    id: 'dating',
    label: 'Blisko.pl',
    icon: Heart,
    tileBg: 'bg-rose-600 text-white',
  },
  { id: 'news', label: 'Newsy', icon: Newspaper, tileBg: 'bg-slate-900 text-white' },
  { id: 'settings', label: 'Ustawienia', icon: Settings, tileBg: 'bg-slate-600 text-white' },
  {
    id: 'playstore',
    label: 'Sklep Play',
    icon: ShoppingBag,
    tileBg: 'bg-white text-emerald-600 border border-slate-200',
  },
];

const CORE_SYSTEM_APP_IDS = new Set<PhoneAppId>([
  'phone',
  'messages',
  'bank',
  'mobywatel',
  'health',
  'browser',
  'gallery',
  'camera',
  'settings',
  'notes',
  'calculator',
  'weather',
  'properties',
  'my_company',
  'playstore',
]);

const APP_GRID_BY_ID = Object.fromEntries(APP_GRID.map((a) => [a.id, a])) as Record<
  PhoneAppId,
  (typeof APP_GRID)[number]
>;

const PLAY_STORE_CATALOG: PlayStoreAppEntry[] = [
  {
    id: 'encrypted_chat',
    label: 'Szyfrowany',
    developer: 'CipherNet Labs',
    category: 'komunikacja',
    categoryLabel: 'Komunikacja',
    description: 'Szyfrowany czat E2E i anonimowe zlecenia międzynarodowe od baronów.',
    sizeMb: '19 MB',
    rating: '4.6',
    downloads: '500 tys.+',
    ageRating: '18+',
    icon: APP_GRID_BY_ID.encrypted_chat.icon,
    tileBg: APP_GRID_BY_ID.encrypted_chat.tileBg,
  },
  {
    id: 'dating',
    label: 'Blisko.pl',
    developer: 'Blisko Media Sp. z o.o.',
    category: 'komunikacja',
    categoryLabel: 'Randki i czat',
    description: 'Portal randkowy: przeglądaj profile, dopasowania i rozmawiaj lokalnie.',
    sizeMb: '54 MB',
    rating: '4.4',
    downloads: '5 mln+',
    ageRating: '18+',
    icon: APP_GRID_BY_ID.dating.icon,
    tileBg: APP_GRID_BY_ID.dating.tileBg,
  },
  {
    id: 'instagram',
    label: 'Instagram',
    developer: 'SocialPixel Inc.',
    category: 'komunikacja',
    categoryLabel: 'Społeczność',
    description: 'Zdjęcia, relacje, komentarze i budowanie zasięgów w sieci.',
    sizeMb: '68 MB',
    rating: '4.5',
    downloads: '1 mld+',
    ageRating: '13+',
    icon: APP_GRID_BY_ID.instagram.icon,
    tileBg: APP_GRID_BY_ID.instagram.tileBg,
  },
  {
    id: 'substances',
    label: 'Substancje',
    developer: 'HarmCheck Studio',
    category: 'rozrywka',
    categoryLabel: 'Zdrowie i dziennik',
    description: 'Dziennik substancji psychoaktywnych, fazy działania, tolerancja i statystyki.',
    sizeMb: '14 MB',
    rating: '4.1',
    downloads: '100 tys.+',
    ageRating: '18+',
    icon: APP_GRID_BY_ID.substances.icon,
    tileBg: APP_GRID_BY_ID.substances.tileBg,
  },
  {
    id: 'trading',
    label: 'Trading',
    developer: 'FinMarket Group',
    category: 'finanse',
    categoryLabel: 'Finanse',
    description: 'Inwestowanie w akcje, kryptowaluty i wykresy giełdowe na żywo.',
    sizeMb: '46 MB',
    rating: '4.3',
    downloads: '10 mln+',
    ageRating: '18+',
    icon: APP_GRID_BY_ID.trading.icon,
    tileBg: APP_GRID_BY_ID.trading.tileBg,
  },
  {
    id: 'casino',
    label: 'Kasyno',
    developer: 'RoyalBet Interactive',
    category: 'rozrywka',
    categoryLabel: 'Rozrywka',
    description: 'Ruletka, gry losowe i zakłady w telefonie.',
    sizeMb: '72 MB',
    rating: '3.9',
    downloads: '1 mln+',
    ageRating: '18+',
    icon: APP_GRID_BY_ID.casino.icon,
    tileBg: APP_GRID_BY_ID.casino.tileBg,
  },
  {
    id: 'mord',
    label: 'MORD',
    developer: 'Małopolski Ośrodek Ruchu',
    category: 'moto_urzedy',
    categoryLabel: 'Auto i urzędy',
    description: 'Zapisy na egzaminy na prawo jazdy, teoria i wyniki jazd.',
    sizeMb: '24 MB',
    rating: '4.0',
    downloads: '500 tys.+',
    ageRating: '12+',
    icon: APP_GRID_BY_ID.mord.icon,
    tileBg: APP_GRID_BY_ID.mord.tileBg,
    imageIconSrc: MORD_APP_ICON_SRC,
  },
  {
    id: 'msad',
    label: 'mSĄD',
    developer: 'Ministerstwo Sprawiedliwości',
    category: 'moto_urzedy',
    categoryLabel: 'Auto i urzędy',
    description: 'Podgląd spraw sądowych, wezwań, wyroków i terminów rozpraw.',
    sizeMb: '21 MB',
    rating: '3.8',
    downloads: '1 mln+',
    ageRating: '16+',
    icon: APP_GRID_BY_ID.msad.icon,
    tileBg: APP_GRID_BY_ID.msad.tileBg,
  },
  {
    id: 'olx',
    label: 'OLX',
    developer: 'OLX Polska',
    category: 'moto_urzedy',
    categoryLabel: 'Ogłoszenia',
    description: 'Kupuj i sprzedawaj używane samochody oraz lokalne ogłoszenia.',
    sizeMb: '39 MB',
    rating: '4.6',
    downloads: '10 mln+',
    ageRating: '12+',
    icon: APP_GRID_BY_ID.olx.icon,
    tileBg: APP_GRID_BY_ID.olx.tileBg,
  },
  {
    id: 'my_vehicles',
    label: 'Moje Pojazdy',
    developer: 'AutoLog Poland',
    category: 'moto_urzedy',
    categoryLabel: 'Motoryzacja',
    description: 'Szybki dostęp do garażu, przebiegu, przeglądów i stanu pojazdów.',
    sizeMb: '27 MB',
    rating: '4.7',
    downloads: '2 mln+',
    ageRating: '3+',
    icon: APP_GRID_BY_ID.my_vehicles.icon,
    tileBg: APP_GRID_BY_ID.my_vehicles.tileBg,
  },
  {
    id: 'autoshare',
    label: 'AutoShare',
    developer: 'AutoShare Fleet',
    category: 'moto_urzedy',
    categoryLabel: 'Motoryzacja',
    description: 'Wystawiaj swoje samochody na wynajem i zarządzaj zapytaniami klientów.',
    sizeMb: '33 MB',
    rating: '4.4',
    downloads: '500 tys.+',
    ageRating: '18+',
    icon: APP_GRID_BY_ID.autoshare.icon,
    tileBg: APP_GRID_BY_ID.autoshare.tileBg,
  },
  {
    id: 'uber',
    label: 'Uber',
    developer: 'Uber Technologies',
    category: 'moto_urzedy',
    categoryLabel: 'Transport',
    description: 'Przyjmuj zlecenia przewozu pasażerów i zarabiaj jako kierowca.',
    sizeMb: '61 MB',
    rating: '4.5',
    downloads: '500 mln+',
    ageRating: '18+',
    icon: APP_GRID_BY_ID.uber.icon,
    tileBg: APP_GRID_BY_ID.uber.tileBg,
  },
  {
    id: 'uberfood',
    label: 'UberFood',
    developer: 'Uber Eats Polska',
    category: 'rozrywka',
    categoryLabel: 'Jedzenie',
    description: 'Zamawiaj posiłki z dowozem prosto do mieszkania lub biura.',
    sizeMb: '49 MB',
    rating: '4.6',
    downloads: '100 mln+',
    ageRating: '3+',
    icon: APP_GRID_BY_ID.uberfood.icon,
    tileBg: APP_GRID_BY_ID.uberfood.tileBg,
  },
  {
    id: 'store',
    label: 'Sklep GSM',
    developer: 'MobileTech PL',
    category: 'finanse',
    categoryLabel: 'Zakupy',
    description: 'Kupuj nowe smartfony, akcesoria oraz korzystaj z serwisu GSM.',
    sizeMb: '28 MB',
    rating: '4.5',
    downloads: '1 mln+',
    ageRating: '3+',
    icon: APP_GRID_BY_ID.store.icon,
    tileBg: APP_GRID_BY_ID.store.tileBg,
  },
  {
    id: 'radio',
    label: 'Radio',
    developer: 'WaveFM Studio',
    category: 'rozrywka',
    categoryLabel: 'Muzyka i audio',
    description: 'Polskie stacje radiowe online bez reklam w tle.',
    sizeMb: '17 MB',
    rating: '4.7',
    downloads: '5 mln+',
    ageRating: '3+',
    icon: APP_GRID_BY_ID.radio.icon,
    tileBg: APP_GRID_BY_ID.radio.tileBg,
  },
  {
    id: 'news',
    label: 'Newsy',
    developer: 'Fakty24 Media',
    category: 'rozrywka',
    categoryLabel: 'Wiadomości',
    description: 'Najważniejsze informacje z kraju, gospodarki i Twojego miasta.',
    sizeMb: '22 MB',
    rating: '4.2',
    downloads: '5 mln+',
    ageRating: '12+',
    icon: APP_GRID_BY_ID.news.icon,
    tileBg: APP_GRID_BY_ID.news.tileBg,
  },
];

const MINI_WIDTH = 220;
const MINI_HEIGHT = 384;
const MINI_SCREEN_INNER_W = 372;
const MINI_SCREEN_INNER_H = 602;
const MINI_SCALE = 216 / MINI_SCREEN_INNER_W;

function clampMiniPos(x: number, y: number): { x: number; y: number } {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(8, window.innerWidth - MINI_WIDTH - 8);
  const maxY = Math.max(70, window.innerHeight - MINI_HEIGHT - 8);
  return {
    x: Math.max(8, Math.min(maxX, x)),
    y: Math.max(70, Math.min(maxY, y)),
  };
}

export const SmartphoneOverlay: React.FC<SmartphoneOverlayProps> = ({
  save,
  theme,
  onChangeTheme,
  isOpen,
  isMinimized,
  isConfiscatedInPrison,
  requestedApp,
  onToggleOpen,
  onToggleMinimized,
  onClearRequestedApp,
  onUpdateSave,
  onAdvanceTime,
  onInspectOlxIn3D,
  onOpenShowroomConfigurator,
  onOpenHealthPanel,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [appHistory, setAppHistory] = useState<PhoneAppId[]>(['home']);
  const activeApp = appHistory[appHistory.length - 1] ?? 'home';
  const [unfolded, setUnfolded] = useState(false);
  const [lagging, setLagging] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<ActiveContactTarget | null>(null);
  const [storeInitialTab, setStoreInitialTab] = useState<'shop' | 'service'>('shop');
  const [browserInitialSite, setBrowserInitialSite] = useState<string | null>(null);
  const [playStoreHighlightApp, setPlayStoreHighlightApp] = useState<string | null>(null);
  const [openVictimPhoneOverlay, setOpenVictimPhoneOverlay] = useState(false);

  // Minimized live floating window drag position
  const [miniPos, setMiniPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 120 };
    return clampMiniPos(window.innerWidth - MINI_WIDTH - 16, window.innerHeight - MINI_HEIGHT - 16);
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  const lagTimerRef = useRef<number | null>(null);
  const phoneScreenFxRef = useRef<HTMLDivElement | null>(null);
  const saveRef = useRef<SaveGame>(save);
  saveRef.current = save;
  const [phaseBannerExpanded, setPhaseBannerExpanded] = useState(false);
  const [phaseBannerMinimized, setPhaseBannerMinimized] = useState(false);

  const phone = getPhoneById(save.activePhoneId);
  const activePhoneRecord = getActivePhoneRecord(save) || {};
  const activePhoneColor = getPhoneColorById(activePhoneRecord.colorId || 'black');
  const maxChargeCap = activePhoneRecord.maxChargeCapPct ?? 100;
  const phoneScaleFactor = getPhoneScaleFactor(save.phoneScale);
  const wallpaper = resolvePhoneWallpaper(save.phoneWallpaper);
  const bankBalance = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;

  // Live substance & alcohol phase detection for smartphone visual effects
  const intoxLevel =
    typeof save.intoxicationLevel === 'number' && Number.isFinite(save.intoxicationLevel)
      ? Math.max(0, Math.min(100, save.intoxicationLevel))
      : 0;
  const intoxBadge = getIntoxicationBadge(intoxLevel);
  const subState = save.substances;
  const subVis = computeSubstanceVisuals(subState, save.currentDate);
  const activeSubstanceBadge = getActiveSubstanceHudBadge(subState);
  const hasCannabisFx = subVis.cannabisIntensity > 0.015;
  const hasAmphFx = Math.abs(subVis.amphetamineIntensity) > 0.01;
  const hasAlcoholFx = intoxLevel >= 10;
  const hasGrayFx = subVis.grayscalePct > 0;
  const psyFxNow = computePsychoactiveSceneFx(save, 0, false);
  const hasPsychoFx = Boolean(
    psyFxNow.hasActive && psyFxNow.dominantSession && psyFxNow.dominantProfile
  );
  const hasAnyPhonePhase = Boolean(
    hasPsychoFx || hasCannabisFx || hasAmphFx || hasAlcoholFx || hasGrayFx || activeSubstanceBadge
  );
  const phonePhaseSignature = `${psyFxNow.dominantSession?.substanceId ?? ''}:${psyFxNow.dominantSession?.currentPhase ?? ''}|${activeSubstanceBadge?.label ?? ''}|${intoxBadge.status}|${subVis.cannabisStage}|${subVis.amphetamineStage}`;

  useEffect(() => {
    setPhaseBannerMinimized(false);
    setPhaseBannerExpanded(false);
  }, [phonePhaseSignature]);

  // Animate smartphone screen optical filters, blur, sway & tremor while under ANY substance or alcohol
  useEffect(() => {
    const el = phoneScreenFxRef.current;
    const activeFx = isOpen && (hasPsychoFx || hasCannabisFx || hasAmphFx || hasAlcoholFx);
    if (!activeFx) {
      if (el) {
        el.style.filter = '';
        el.style.transform = '';
      }
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let rafId = 0;
    let lastApplyMs = 0;

    const applyFrame = (nowMs: number) => {
      rafId = window.requestAnimationFrame(applyFrame);
      if (nowMs - lastApplyMs < 32) return; // ~30 FPS smooth overlay without overhead
      lastApplyMs = nowMs;

      const target = phoneScreenFxRef.current;
      if (!target) return;
      const nowSec = nowMs * 0.001;

      const filterParts: string[] = [];
      let tx = 0;
      let ty = 0;
      let rot = 0;
      let scale = 1;

      if (hasAmphFx) {
        const amph = subVis.amphetamineIntensity;
        if (amph > 0.01) {
          const rawFocus = Math.max(0, Math.sin(nowSec * 0.78) * Math.sin(nowSec * 0.31 + 0.6));
          const focusFlutter = Math.pow(rawFocus, 3.0) * amph;
          const glitchNorm = Math.max(0, Math.min(1, (amph - 0.5) / 0.5));
          const rawGlitch = Math.max(0, Math.sin(nowSec * 0.64 + 2.3) * Math.sin(nowSec * 0.27 + 0.8));
          const perceptionGlitch = Math.pow(rawGlitch, 3.8) * glitchNorm;
          const microBlurPx = focusFlutter * 0.55 + perceptionGlitch * 0.45;
          if (microBlurPx > 0.04) {
            filterParts.push(`blur(${microBlurPx.toFixed(2)}px)`);
          }
          if (!reducedMotion && amph > 0.14) {
            const rawTremor = Math.max(
              0,
              Math.sin(nowSec * 0.85 + 0.4) * Math.sin(nowSec * 0.41 + 1.9)
            );
            const tremorEnv = Math.pow(rawTremor, 2.8) * Math.max(0, Math.min(1, (amph - 0.42) / 0.58));
            tx += Math.sin(nowSec * 2.1) * 0.8 * amph + (tremorEnv > 0.02 ? Math.sin(nowSec * 48) * 1.4 * tremorEnv : 0);
            ty += Math.cos(nowSec * 1.6) * 0.6 * amph + (tremorEnv > 0.02 ? Math.cos(nowSec * 57) * 1.1 * tremorEnv : 0);
            scale = 1 + amph * 0.006;
          }
        } else if (amph < -0.01) {
          const crash = -amph;
          const wearyBlurPx = crash * 0.42;
          if (wearyBlurPx > 0.05) {
            filterParts.push(`blur(${wearyBlurPx.toFixed(2)}px)`);
          }
        }
      } else if (hasCannabisFx) {
        const ci = subVis.cannabisIntensity;
        const rawFocus = Math.max(0, Math.sin(nowSec * 0.46) * Math.sin(nowSec * 0.19 + 1.05));
        const focusDrift = Math.pow(rawFocus, 2.2) * ci;
        const blurPx = (ci * 0.68 + focusDrift * 0.65).toFixed(2);
        filterParts.push(`blur(${blurPx}px)`);
        if (!reducedMotion) {
          tx += Math.sin(nowSec * 0.72) * 1.8 * ci;
          ty += Math.cos(nowSec * 0.53 + 0.6) * 1.4 * ci;
          rot += Math.sin(nowSec * 0.41) * 0.45 * ci;
          scale = 1 + 0.009 * ci;
        }
      }

      if (hasAlcoholFx) {
        const alcStrength = Math.max(0, Math.min(1, (intoxLevel - 10) / 85));
        const alcBlur =
          intoxLevel >= 55
            ? 0.85 + Math.sin(nowSec * 2.2) * 0.35 * alcStrength
            : intoxLevel >= 30
              ? 0.42 + Math.sin(nowSec * 1.7) * 0.18 * alcStrength
              : 0.15;
        filterParts.push(`blur(${alcBlur.toFixed(2)}px)`);
        if (!reducedMotion) {
          const waveSpeed = intoxLevel >= 55 ? 2.6 : 1.7;
          const swayAmp = intoxLevel >= 55 ? 3.2 : intoxLevel >= 30 ? 1.8 : 0.65;
          const rotAmp = intoxLevel >= 55 ? 0.95 : intoxLevel >= 30 ? 0.48 : 0.18;
          tx += Math.sin(nowSec * waveSpeed) * swayAmp;
          ty += Math.cos(nowSec * (waveSpeed * 0.82) + 0.7) * (swayAmp * 0.72);
          rot += Math.sin(nowSec * (waveSpeed * 0.68)) * rotAmp;
          scale = Math.max(scale, 1 + (intoxLevel >= 55 ? 0.022 : 0.012));
        }
      }

      const livePsy = hasPsychoFx
        ? computePsychoactiveSceneFx(saveRef.current, nowSec, reducedMotion)
        : null;
      const combinedFilter = [livePsy?.cssFilter, ...filterParts].filter(Boolean).join(' ');
      const legacyTransform =
        tx !== 0 || ty !== 0 || rot !== 0 || scale !== 1
          ? `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})`
          : '';
      const combinedTransform = [livePsy?.cssTransform, legacyTransform].filter(Boolean).join(' ');

      target.style.filter = combinedFilter;
      target.style.transform = combinedTransform;
    };

    rafId = window.requestAnimationFrame(applyFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      const target = phoneScreenFxRef.current;
      if (target) {
        target.style.filter = '';
        target.style.transform = '';
      }
    };
  }, [
    isOpen,
    isMinimized,
    hasPsychoFx,
    hasCannabisFx,
    hasAmphFx,
    hasAlcoholFx,
    intoxLevel,
    subVis.amphetamineIntensity,
    subVis.cannabisIntensity,
  ]);

  // Reset unfold if player switches to a non-foldable phone
  useEffect(() => {
    if (!phone.foldable && unfolded) {
      setUnfolded(false);
    }
  }, [phone.foldable, unfolded]);

  // Keep minimized window safely clamped when viewport resizes
  useEffect(() => {
    const handleResize = () => {
      setMiniPos((prev) => clampMiniPos(prev.x, prev.y));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Dragging logic for minimized phone window
  useEffect(() => {
    if (!isDragging) return;
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragOffsetRef.current) return;
      const next = clampMiniPos(
        e.clientX - dragOffsetRef.current.dx,
        e.clientY - dragOffsetRef.current.dy
      );
      setMiniPos(next);
    };
    const handlePointerUp = () => {
      dragOffsetRef.current = null;
      setIsDragging(false);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging]);

  // Clean up any pending microlag timer on unmount
  useEffect(() => {
    return () => {
      if (lagTimerRef.current !== null) {
        window.clearTimeout(lagTimerRef.current);
      }
    };
  }, []);

  const confiscated = Boolean(isConfiscatedInPrison || isPhoneConfiscatedInPrison(save));
  const playerZone = getPlayerLocationZone(save);
  const effectiveChargeSource = getEffectivePhoneChargeSource(save);
  const canChargeHere =
    !confiscated && (playerZone === 'dom' || playerZone === 'budynek' || playerZone === 'auto');

  const batteryPct =
    typeof save.phoneBatteryPct === 'number' && Number.isFinite(save.phoneBatteryPct)
      ? Math.max(0, Math.min(maxChargeCap, save.phoneBatteryPct))
      : maxChargeCap;
  const batteryRounded = Math.max(0, Math.min(maxChargeCap, Math.round(batteryPct)));
  const isBatteryDead = batteryPct <= 0.05;
  const isCharging =
    canChargeHere && effectiveChargeSource !== 'brak' && batteryPct < maxChargeCap - 0.05;

  const handleToggleCharging = () => {
    if (!canChargeHere) {
      if (save.phoneCharging || (save.phoneChargeSource && save.phoneChargeSource !== 'brak')) {
        onUpdateSave(setPhoneChargingState(save, false));
      }
      return;
    }
    onUpdateSave(setPhoneChargingState(save, !isCharging));
  };

  const commitAppNavigation = (nextApp: PhoneAppId, mode: 'push' | 'home' | 'back') => {
    if (mode === 'home') {
      setAppHistory(['home']);
    } else if (mode === 'back') {
      setAppHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['home']));
    } else {
      setAppHistory((prev) => {
        if (prev[prev.length - 1] === nextApp) return prev;
        return [...prev.slice(-12), nextApp];
      });
    }
  };

  const navigateAppWithHardwarePerf = (
    nextApp: PhoneAppId,
    mode: 'push' | 'home' | 'back' = nextApp === 'home' ? 'home' : 'push'
  ) => {
    if (isBatteryDead) return;

    if (lagTimerRef.current !== null) {
      window.clearTimeout(lagTimerRef.current);
      lagTimerRef.current = null;
    }

    // Internet browser runs its own network connection / page loading cycle respecting phone.openLagMs
    if (nextApp === 'browser' && mode !== 'back') {
      setLagging(false);
      commitAppNavigation('browser', mode);
      return;
    }

    const heavyApp =
      nextApp === 'olx' ||
      nextApp === 'store' ||
      nextApp === 'bank' ||
      nextApp === 'mobywatel' ||
      nextApp === 'msad' ||
      nextApp === 'trading' ||
      nextApp === 'casino';
    const baseLag = nextApp === 'home' ? Math.round(phone.openLagMs * 0.4) : phone.openLagMs;
    const lagMs = baseLag + (heavyApp ? Math.round(phone.scrollLagMs * 0.5) : 0);

    if (lagMs > 0) {
      setLagging(true);
      lagTimerRef.current = window.setTimeout(() => {
        commitAppNavigation(nextApp, mode);
        setLagging(false);
        lagTimerRef.current = null;
      }, lagMs);
    } else {
      setLagging(false);
      commitAppNavigation(nextApp, mode);
    }
  };

  const handleBackNavigation = () => {
    if (isBatteryDead) return;
    if (appHistory.length <= 1) {
      if (activeApp !== 'home') {
        navigateAppWithHardwarePerf('home', 'home');
      }
      return;
    }
    const prevApp = appHistory[appHistory.length - 2] ?? 'home';
    navigateAppWithHardwarePerf(prevApp, 'back');
  };

  const installedOptionalApps = new Set(
    Array.isArray(save.installedPhoneApps) ? save.installedPhoneApps : []
  );

  const isPhoneAppInstalled = (appId: PhoneAppId): boolean =>
    CORE_SYSTEM_APP_IDS.has(appId) || installedOptionalApps.has(appId);

  const openAppOrPlayStore = (appId: PhoneAppId, mode: 'push' | 'home' | 'back' = appId === 'home' ? 'home' : 'push') => {
    if (appId !== 'home' && !isPhoneAppInstalled(appId)) {
      setPlayStoreHighlightApp(appId);
      navigateAppWithHardwarePerf('playstore', 'push');
      return;
    }
    navigateAppWithHardwarePerf(appId, mode);
  };

  useEffect(() => {
    if (requestedApp) {
      onToggleMinimized(false);
      openAppOrPlayStore(requestedApp, requestedApp === 'home' ? 'home' : 'push');
      onClearRequestedApp();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedApp]);

  const handleOpenContactFromOlx = (target: ActiveContactTarget, callMode: boolean) => {
    setPendingTarget(target);
    navigateAppWithHardwarePerf(callMode ? 'phone' : 'messages');
  };

  const handleClosePhone = () => {
    onToggleMinimized(false);
    onToggleOpen(false);
  };

  const handleClosePhoneAndCharge = () => {
    if (canChargeHere && batteryPct < maxChargeCap - 0.05 && !isCharging) {
      onUpdateSave(setPhoneChargingState(save, true));
    }
    onToggleMinimized(false);
    onToggleOpen(false);
  };

  const handleEnterMinimized = () => {
    setMiniPos((prev) => clampMiniPos(prev.x, prev.y));
    onToggleMinimized(true);
  };

  const handleStartDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    dragOffsetRef.current = {
      dx: e.clientX - miniPos.x,
      dy: e.clientY - miniPos.y,
    };
    setIsDragging(true);
  };

  // Frame styling based on smartphone tier/hardware
  const frameOuterClass =
    phone.frameStyle === 'thick-notch'
      ? 'rounded-[26px] p-[11px] pb-[20px] border-[3px] border-slate-700 shadow-2xl'
      : phone.frameStyle === 'slim-punch'
        ? 'rounded-[32px] p-[7px] pb-[9px] border-2 border-slate-600 shadow-2xl'
        : 'rounded-[38px] p-[5px] border-2 border-stone-500/80 shadow-2xl';

  const screenInnerClass =
    phone.frameStyle === 'thick-notch'
      ? 'rounded-[16px]'
      : phone.frameStyle === 'slim-punch'
        ? 'rounded-[25px]'
        : 'rounded-[32px]';

  const containerWidthClass =
    phone.foldable && unfolded ? 'w-[94vw] sm:w-[620px]' : 'w-[92vw] sm:w-[372px]';

  const renderStatusBatteryIcon = () => {
    if (batteryRounded <= 15) {
      return <BatteryWarning className="w-3.5 h-3.5 text-rose-500" />;
    }
    if (batteryRounded <= 35) {
      return <BatteryLow className="w-3.5 h-3.5 text-amber-400" />;
    }
    if (batteryRounded <= 75) {
      return <BatteryMedium className="w-3.5 h-3.5 text-emerald-400" />;
    }
    return <BatteryFull className="w-3.5 h-3.5 text-emerald-400" />;
  };

  const batteryTextColor =
    batteryRounded <= 15
      ? 'text-rose-400'
      : batteryRounded <= 35
        ? 'text-amber-300'
        : 'text-white';

  const renderInnerDisplay = (insideMini = false) => (
    <div
      className={`relative flex-1 flex flex-col overflow-hidden bg-[#F1F5F9] dark:bg-[#0B1120] ${
        insideMini ? 'rounded-b-[14px]' : screenInnerClass
      }`}
    >
      {/* Hardware Camera Cutout */}
      {!insideMini && phone.frameStyle === 'thick-notch' && (
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-30 h-5 w-16 rounded-b-2xl bg-black flex items-center justify-center">
          <span className="h-2 w-2 rounded-full bg-slate-800 border border-slate-700" />
        </div>
      )}
      {!insideMini && phone.frameStyle === 'slim-punch' && (
        <div className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 z-30 h-3 w-3 rounded-full bg-black ring-1 ring-slate-700" />
      )}
      {!insideMini && (phone.frameStyle === 'ultra-island' || phone.frameStyle === 'foldable') && (
        <div className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 z-30 h-4.5 w-24 rounded-full bg-black flex items-center justify-end px-2">
          <span className="h-2 w-2 rounded-full bg-slate-800" />
        </div>
      )}

      {/* Status Bar */}
      <div className="relative z-20 flex items-center justify-between px-4 pt-2 pb-1.5 bg-slate-950 text-white text-[10px] font-mono select-none">
        <span className="tabular-nums">{formatGameTime(save.currentTimeMinutes)}</span>
        <div className="flex items-center gap-1.5">
          {(() => {
            const el = getPlayerElectronics(save);
            const maxPb = getPlayerPowerBankMaxCapacityPct(el.ownedIds);
            if (maxPb <= 0 || el.powerBankChargePct <= 0 || batteryRounded >= maxChargeCap) return null;
            return (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const res = usePortablePowerBank(save, maxChargeCap);
                  if (!res.error) onUpdateSave(res.nextState);
                }}
                title={`Doładuj telefon z powerbanku (zapas: ${el.powerBankChargePct}%)`}
                className="inline-flex items-center gap-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[9px] font-black cursor-pointer"
              >
                <Zap className="w-2.5 h-2.5 fill-current" />
                <span>PB</span>
              </button>
            );
          })()}
          <span>{phone.networkLabel}</span>
          <Signal className="w-3 h-3" />
          {isCharging ? (
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          ) : (
            renderStatusBatteryIcon()
          )}
          <span className={`tabular-nums ${isCharging ? 'text-emerald-400 font-bold' : batteryTextColor}`}>
            {isCharging ? `⚡${batteryRounded}%` : `${batteryRounded}%`}
          </span>
        </div>
      </div>

      {/* Screen Content + Live Substance Phase Effects + Dead Battery / Microlag / Screen Burn-In Overlays */}
      <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
        {/* Live Substance / Alcohol Phase Status Strip inside Phone */}
        {hasAnyPhonePhase && !isBatteryDead && !phaseBannerMinimized && (() => {
          const promileInfo = hasAlcoholFx ? computeBreathalyzerPromile(intoxLevel) : null;
          const isOverdose = Boolean(subState?.powderOverdoseActive && (subState?.powderPhaseMinutesLeft || 0) > 0);
          const isStim = subVis.amphetamineIntensity > 0.01;
          const isComedown = subVis.amphetamineIntensity < -0.01;
          const isCannabis = hasCannabisFx;
          const minsLeft = isStim || isOverdose
            ? Math.ceil(subState?.powderPhaseMinutesLeft || 0)
            : isCannabis
              ? Math.ceil(subState?.cannabisPhaseMinutesLeft || 0)
              : isComedown
                ? Math.ceil(subState?.powderComedownMinutesLeft || 0)
                : 0;

          const psyDomSession = psyFxNow.dominantSession;
          const psyDomProfile = psyFxNow.dominantProfile;
          const psyActiveLead = psyFxNow.activeList[0];
          const psyShowVision =
            psyDomProfile &&
            psyDomSession &&
            (psyDomSession.currentPhase === 'onset' ||
              psyDomSession.currentPhase === 'peak' ||
              psyDomSession.currentPhase === 'offset');

          const stripToneClass = hasPsychoFx
            ? 'bg-slate-950/92 text-slate-100'
            : isOverdose
              ? 'bg-rose-950/92 border-rose-500/60 text-rose-100'
              : isStim
                ? 'bg-sky-950/92 border-cyan-400/55 text-cyan-100'
                : isCannabis
                  ? 'bg-emerald-950/92 border-emerald-400/55 text-emerald-100'
                  : isComedown
                    ? 'bg-amber-950/92 border-amber-500/50 text-amber-100'
                    : intoxLevel >= 55
                      ? 'bg-rose-950/90 border-rose-400/55 text-rose-100'
                      : hasAlcoholFx
                        ? 'bg-amber-950/90 border-amber-400/50 text-amber-100'
                        : 'bg-slate-900/95 border-slate-600/60 text-slate-200';

          const primaryText =
            hasPsychoFx && psyActiveLead && psyDomSession
              ? `${psyActiveLead.icon} ${psyActiveLead.name}${psyFxNow.activeList.length > 1 ? ` +${psyFxNow.activeList.length - 1}` : ''} • ${psyFxNow.dominantPhaseLabel}`
              : activeSubstanceBadge
                ? `${activeSubstanceBadge.label}${minsLeft > 0 ? ` · ${minsLeft} min` : ''}`
                : hasGrayFx
                  ? `🌫️ Zszarzenie barw · ${subVis.grayscalePct}%`
                  : `${intoxBadge.label}${promileInfo ? ` (${promileInfo.formatted})` : ''}`;

          const secondaryAlcohol =
            (hasPsychoFx || activeSubstanceBadge) && hasAlcoholFx
              ? `${intoxBadge.label}${promileInfo ? ` (${promileInfo.formatted})` : ''}`
              : null;

          const detailText = [
            hasPsychoFx ? psyFxNow.dominantCaption : null,
            psyShowVision && psyDomProfile ? VISION_CAPTION_BY_STYLE[psyDomProfile.style] : null,
            !hasPsychoFx ? subVis.statusDescription || activeSubstanceBadge?.detail || null : null,
            hasAlcoholFx
              ? `Alkohol we krwi: ${Math.round(intoxLevel)}%${promileInfo ? ` (~${promileInfo.formatted})` : ''} — obraz na ekranie faluje i rozmywa się.`
              : null,
          ]
            .filter(Boolean)
            .join(' • ');

          return (
            <div
              className={`relative z-[35] shrink-0 border-b px-2.5 py-1.5 text-[10px] backdrop-blur-md transition-colors ${stripToneClass}`}
              style={
                hasPsychoFx && psyDomProfile
                  ? { borderBottomColor: `${psyDomProfile.accentHex}99` }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => setPhaseBannerExpanded((v) => !v)}
                  className="min-w-0 flex-1 text-left flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-extrabold cursor-pointer"
                  title="Kliknij, aby zobaczyć szczegóły aktywnej fazy"
                >
                  <span
                    className="truncate"
                    style={
                      hasPsychoFx && psyDomProfile
                        ? { color: psyDomProfile.accentHex }
                        : undefined
                    }
                  >
                    {primaryText}
                  </span>
                  {secondaryAlcohol && (
                    <span className="text-[9px] font-bold opacity-85 truncate">
                      + {secondaryAlcohol}
                    </span>
                  )}
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  {hasPsychoFx && psyDomSession && (
                    <span className="font-mono text-[9px] font-bold px-1 py-0.5 rounded bg-white/10 border border-white/20 tabular-nums">
                      {psyDomSession.phaseProgressPct}%
                    </span>
                  )}
                  {!hasPsychoFx && hasCannabisFx && (
                    <span className="font-mono text-[9px] font-bold px-1 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/35 tabular-nums">
                      {Math.round(subVis.cannabisIntensity * 100)}%
                    </span>
                  )}
                  {!hasPsychoFx && hasAmphFx && (
                    <span className="font-mono text-[9px] font-bold px-1 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/35 tabular-nums">
                      {subVis.amphetamineIntensity > 0 ? '+' : ''}
                      {Math.round(subVis.amphetamineIntensity * 100)}%
                    </span>
                  )}
                  {!insideMini && (
                    <button
                      type="button"
                      onClick={() => setPhaseBannerMinimized(true)}
                      className="p-0.5 rounded hover:bg-white/15 opacity-75 hover:opacity-100 cursor-pointer"
                      title="Ukryj pasek fazy (efekty na ekranie zostaną)"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              {hasPsychoFx && psyDomSession && psyDomProfile && (
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, psyDomSession.phaseProgressPct)}%`,
                      backgroundColor: psyDomProfile.accentHex,
                    }}
                  />
                </div>
              )}
              {phaseBannerExpanded && detailText && (
                <p className="mt-1 text-[9.5px] leading-snug font-medium opacity-90">
                  {detailText}
                </p>
              )}
            </div>
          );
        })()}

        {/* Subtle compact restore chip when phase banner was minimized */}
        {hasAnyPhonePhase && !isBatteryDead && phaseBannerMinimized && (
          <button
            type="button"
            onClick={() => setPhaseBannerMinimized(false)}
            className="absolute top-1.5 right-1.5 z-[35] rounded-full bg-slate-950/85 border border-white/20 px-2 py-0.5 text-[9px] font-extrabold text-amber-300 shadow cursor-pointer hover:bg-slate-900"
            style={
              hasPsychoFx && psyFxNow.dominantProfile
                ? {
                    borderColor: `${psyFxNow.dominantProfile.accentHex}aa`,
                    color: psyFxNow.dominantProfile.accentHex,
                  }
                : undefined
            }
            title="Pokaż informacje o aktywnej fazie"
          >
            {hasPsychoFx && psyFxNow.activeList[0]
              ? `${psyFxNow.activeList[0].icon} ${psyFxNow.activeList[0].name}`
              : activeSubstanceBadge
                ? activeSubstanceBadge.label.split(' ').slice(0, 2).join(' ')
                : intoxBadge.label}
          </button>
        )}

        <div ref={phoneScreenFxRef} className="relative flex-1 min-h-0 overflow-hidden">
          {hasPsychoFx && !isBatteryDead && (
            <PsychoactiveSceneFxLayer save={save} compact showPhaseBanner={false} />
          )}
          {activePhoneRecord.screenBurnIn && !isBatteryDead && (
            <div
              className="pointer-events-none absolute inset-0 z-30"
              style={{
                boxShadow: `inset 0 0 ${Math.round(22 + activePhoneRecord.screenBurnInSeverity * 0.25)}px rgba(245, 158, 11, ${Math.min(0.42, 0.16 + activePhoneRecord.screenBurnInSeverity * 0.0028)})`,
                background: `radial-gradient(circle at 90% 15%, rgba(250, 204, 21, ${Math.min(0.24, 0.08 + activePhoneRecord.screenBurnInSeverity * 0.0016)}) 0%, transparent 42%), radial-gradient(circle at 10% 85%, rgba(234, 88, 12, ${Math.min(0.18, 0.06 + activePhoneRecord.screenBurnInSeverity * 0.0012)}) 0%, transparent 40%)`,
              }}
            />
          )}
        {isBatteryDead && (
          <div className="absolute inset-0 z-40 bg-black text-white flex flex-col items-center justify-center p-6 text-center space-y-3.5">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl border ${
                isCharging
                  ? 'bg-emerald-950/70 border-emerald-500/50'
                  : 'bg-rose-950/70 border-rose-500/40'
              }`}
            >
              {isCharging ? (
                <BatteryCharging className="w-9 h-9 text-emerald-400 animate-pulse" />
              ) : (
                <BatteryWarning className="w-9 h-9 text-rose-500 animate-pulse" />
              )}
            </div>
            <div className="space-y-1">
              <p
                className={`font-mono text-lg font-bold tabular-nums ${
                  isCharging ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isCharging ? '0% · Ładowanie...' : '0% · Rozładowany'}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed max-w-[245px]">
                {isCharging
                  ? `Ładowarka podłączona do ${phone.name} (${effectiveChargeSource === 'auto' ? 'w aucie' : effectiveChargeSource === 'budynek' ? 'w budynku' : 'w mieszkaniu'}). Zbieranie energii do uruchomienia systemu...`
                  : canChargeHere
                    ? `Bateria w ${phone.name} wyczerpała się. Podłącz ładowarkę ${playerZone === 'auto' ? 'samochodową w aucie' : playerZone === 'budynek' ? 'w gniazdku budynku' : 'w mieszkaniu'}.`
                    : `Bateria w ${phone.name} wyczerpała się. Wejdź do dowolnego budynku, wróć do mieszkania lub wsiądź do samochodu, aby naładować telefon.`}
              </p>
            </div>
            <div className="rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2 text-[11px] text-slate-300 space-y-0.5">
              <p className="font-mono text-emerald-400 font-semibold">
                {phone.chargeLabel} ({phone.chargeWatts}W)
              </p>
              <p className="text-[10px] text-slate-400">
                Pełne ładowanie 0% → 100%: {formatPhoneChargeGameTime(phone.chargeSeconds)} (ok. {phone.chargeSeconds} s przy 1x)
              </p>
            </div>
            <div className="flex flex-col gap-2 w-full max-w-[230px]">
              {(() => {
                const el = getPlayerElectronics(save);
                const maxPb = getPlayerPowerBankMaxCapacityPct(el.ownedIds);
                if (maxPb <= 0 || el.powerBankChargePct <= 0) return null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      const res = usePortablePowerBank(save, maxChargeCap);
                      if (!res.error) onUpdateSave(res.nextState);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 cursor-pointer shadow-lg transition-colors"
                  >
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    <span>Użyj Powerbanku ({el.powerBankChargePct}%)</span>
                  </button>
                );
              })()}
              {canChargeHere && !isCharging && (
                <button
                  type="button"
                  onClick={handleToggleCharging}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-white cursor-pointer shadow-lg transition-colors"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  {playerZone === 'auto'
                    ? 'Ładuj w aucie teraz'
                    : playerZone === 'budynek'
                      ? 'Ładuj w budynku teraz'
                      : 'Podłącz ładowarkę teraz'}
                </button>
              )}
              {canChargeHere ? (
                <button
                  type="button"
                  onClick={handleClosePhoneAndCharge}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  {playerZone === 'auto'
                    ? 'Schowaj i ładuj w aucie'
                    : playerZone === 'budynek'
                      ? `Schowaj i ładuj w budynku (${phone.chargeWatts}W)`
                      : `Schowaj i ładuj (${phone.chargeWatts}W)`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClosePhone}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  Schowaj telefon
                </button>
              )}
            </div>
          </div>
        )}

        <AnimatePresence>
          {!isBatteryDead && lagging && (
            <motion.div
              key="phone-lagging-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.12 } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              className="absolute inset-0 z-30 bg-slate-950/70 flex flex-col items-center justify-center text-white px-4 text-center"
            >
              <div className="h-6 w-6 rounded-full border-2 border-white/30 border-t-white animate-spin mb-2" />
              <p className="text-[11px] font-mono">Ładowanie ({phone.name})...</p>
              <p className="text-[10px] text-slate-300 mt-0.5 tabular-nums">
                Mikrolag · {phone.openLagMs} ms · {phone.ramGb} GB RAM / {phone.refreshHz} Hz
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeApp}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.985, y: 8 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1, transition: { duration: 0.08 } }
                : {
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
                  }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.06 } }
                : {
                    opacity: 0,
                    scale: 0.985,
                    y: -6,
                    transition: { duration: 0.12, ease: [0.4, 0, 1, 1] },
                  }
            }
            className="h-full"
          >
        {activeApp === 'home' && (
          <div
            className="relative h-full overflow-y-auto p-4 flex flex-col justify-between"
            style={{
              backgroundColor: wallpaper.isLight ? '#f1f5f9' : '#0b1120',
              backgroundImage: wallpaper.imageUrl
                ? `url(${wallpaper.imageUrl})`
                : wallpaper.gradientCss,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {/* Subtle legibility overlay over photo wallpapers */}
            {wallpaper.imageUrl && (
              <div
                className={`pointer-events-none absolute inset-0 ${
                  wallpaper.isLight
                    ? 'bg-gradient-to-b from-white/40 via-white/25 to-white/45'
                    : 'bg-gradient-to-b from-slate-950/55 via-slate-950/35 to-slate-950/65'
                }`}
              />
            )}

            <div className="relative z-10 space-y-3.5">
              {/* Lock/Home Clock & Device Header */}
              <div className="px-1 pt-1 text-center space-y-0.5">
                <p
                  className={`font-display text-3xl font-light tracking-tight tabular-nums ${
                    wallpaper.isLight ? 'text-[#0F172A]' : 'text-white drop-shadow'
                  }`}
                >
                  {formatGameTime(save.currentTimeMinutes)}
                </p>
                <p
                  className={`text-xs ${
                    wallpaper.isLight ? 'text-[#475569]' : 'text-slate-200 drop-shadow'
                  }`}
                >
                  {formatShortDatePL(save.currentDate)} ·{' '}
                  <span
                    className={`font-mono text-[11px] ${
                      wallpaper.isLight ? 'text-[#475569]' : 'text-slate-300'
                    }`}
                  >
                    {phone.name}
                  </span>
                </p>
              </div>

              {/* Compact mBank Account Quick Widget */}
              <div
                className={`rounded-2xl border px-3 py-2 backdrop-blur-md flex items-center justify-between gap-2 ${
                  wallpaper.isLight
                    ? 'bg-white/85 border-[#E2E8F0] text-[#0F172A] shadow-xs'
                    : 'bg-slate-950/55 border-white/15 text-white shadow-sm'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`text-[10px] font-medium leading-tight ${
                      wallpaper.isLight ? 'text-[#475569]' : 'text-slate-300'
                    }`}
                  >
                    Konto mBank
                  </p>
                  <p className="font-mono text-sm font-bold tabular-nums leading-tight truncate">
                    {formatPLN(bankBalance)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateAppWithHardwarePerf('bank')}
                  className="rounded-xl bg-[#ae0018] hover:bg-[#910014] px-2.5 py-1.5 text-[10px] font-bold text-white shadow-xs cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Otwórz Bank
                </button>
              </div>

              {(save.stolenVictimPhones || []).some((p) => p.disposedStatus === 'active') && (
                <div className="rounded-2xl border border-amber-400/60 bg-amber-950/75 px-3 py-2 text-amber-100 shadow-sm flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-amber-300 leading-tight">
                      📱 Skradziony telefon ofiary (
                      {(save.stolenVictimPhones || []).filter((p) => p.disposedStatus === 'active').length})
                    </p>
                    <p className="text-[10px] text-amber-100/85 truncate leading-tight">
                      Napisz do bliskich o pilny przelew BLIK
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenVictimPhoneOverlay(true)}
                    className="rounded-xl bg-amber-500 hover:bg-amber-400 px-2.5 py-1.5 text-[10px] font-black text-slate-950 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Otwórz
                  </button>
                </div>
              )}

              {/* Apps Grid */}
              <div
                className={`grid gap-2.5 ${
                  phone.foldable && unfolded ? 'grid-cols-6' : 'grid-cols-4'
                }`}
              >
                {APP_GRID.filter((app) => isPhoneAppInstalled(app.id)).map((app) => {
                  const Icon = app.icon;
                  const isMBank = app.id === 'bank';
                  const isMObywatel = app.id === 'mobywatel';
                  const isMord = app.id === 'mord';
                  const isMSad = app.id === 'msad';
                  const isHealth = app.id === 'health';
                  const isEncryptedChat = app.id === 'encrypted_chat';
                  const isAutoShare = app.id === 'autoshare';
                  const isDating = app.id === 'dating';
                  const isPlayStore = app.id === 'playstore';
                  const uninstalledPlayAlerts = isPlayStore
                    ? (!installedOptionalApps.has('encrypted_chat') ? getUnreadSmugglingOffersCount(save) : 0) +
                      (!installedOptionalApps.has('dating') ? getUnreadDatingMatchesCount(save) : 0) +
                      (!installedOptionalApps.has('mord') ? getUnreadMordNotificationsCount(save) : 0) +
                      (!installedOptionalApps.has('msad') ? getPendingCourtCases(save).length : 0) +
                      (!installedOptionalApps.has('autoshare') ? ensureP2PRentalState(save).inquiries.length : 0)
                    : 0;
                  const unpaidFineCount = isMObywatel ? getUnpaidCourtFines(save).length : 0;
                  const unreadMordCount = isMord ? getUnreadMordNotificationsCount(save) : 0;
                  const unreadBankAmlCount = isMBank ? getUnreadBankAmlCount(save) : 0;
                  const pendingCourtCount = isMSad ? getPendingCourtCases(save).length : 0;
                  const unreadEncryptedCount = isEncryptedChat ? getUnreadSmugglingOffersCount(save) : 0;
                  const unreadDatingCount = isDating ? getUnreadDatingMatchesCount(save) : 0;
                  const p2pInquiriesCount = isAutoShare ? ensureP2PRentalState(save).inquiries.length : 0;
                  const unreadRentalCount =
                    app.id === 'messages' || app.id === 'phone'
                      ? Object.values(save.aiThreads || {}).filter(
                          (t) => t.role === 'rental_agency' && t.unread
                        ).length +
                        (app.id === 'messages'
                          ? (save.automotivePortals?.rentalHistory || []).filter(
                              (c) => (c.damageBillPln ?? 0) > 0 && !c.damageBillPaid
                            ).length
                          : 0)
                      : 0;
                  const healthAlertCount = isHealth
                    ? (() => {
                        const hw = getHealthAndWelfareState(save);
                        const todayAppts = hw.appointments.filter(
                          (a) => a.status === 'scheduled' && a.date === save.currentDate
                        ).length;
                        return hw.activeSymptoms.length + todayAppts;
                      })()
                    : 0;
                  const myCompanyAlertCount =
                    app.id === 'my_company'
                      ? (save.business?.status === 'pending_branch_signing' ? 1 : 0) +
                        (save.business?.activeCrisis ? 1 : 0) +
                        getBusinessObligationsSummary(save.business).unpaidCount
                      : 0;
                  return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          if (app.id === 'store') setStoreInitialTab('shop');
                          if (app.id === 'browser') setBrowserInitialSite(null);
                          navigateAppWithHardwarePerf(app.id);
                        }}
                        className="flex flex-col items-center gap-1 group cursor-pointer"
                      >
                      {isMBank ? (
                        <div className="relative h-12 w-12">
                          <div className="relative flex h-12 w-12 flex-col items-center justify-center rounded-2xl bg-white shadow-md overflow-hidden transition-transform group-hover:scale-105 border border-slate-200">
                            <div className="absolute top-0 inset-x-0 h-2 flex">
                              <span className="flex-1 bg-[#e30613]" />
                              <span className="flex-1 bg-[#f59e0b]" />
                              <span className="flex-1 bg-[#b3001b]" />
                              <span className="flex-1 bg-[#0070ba]" />
                              <span className="flex-1 bg-[#008520]" />
                            </div>
                            <span className="mt-1.5 font-display text-lg font-black tracking-tighter text-slate-900 leading-none">
                              m
                            </span>
                          </div>
                          {unreadBankAmlCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#e30613] text-[10px] font-extrabold text-white flex items-center justify-center shadow ring-2 ring-slate-900">
                              {unreadBankAmlCount > 9 ? '9+' : unreadBankAmlCount}
                            </span>
                          )}
                        </div>
                      ) : isMObywatel ? (
                        <div className="relative h-12 w-12">
                          <img
                            src="/assets/aistudio/IMG_4e73fbf4-6ec6-4d54-93e7-42e3a3e5604c_0b227a51.png"
                            alt="mObywatel"
                            className="h-12 w-12 rounded-2xl object-cover shadow-md transition-transform group-hover:scale-105 bg-white"
                          />
                          {unpaidFineCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#dc143c] text-[10px] font-extrabold text-white flex items-center justify-center shadow ring-2 ring-slate-900">
                              {unpaidFineCount}
                            </span>
                          )}
                        </div>
                      ) : isMord ? (
                        <div className="relative h-12 w-12">
                          <img
                            src={MORD_APP_ICON_SRC}
                            alt="MORD"
                            referrerPolicy="no-referrer"
                            className="h-12 w-12 rounded-2xl object-cover shadow-md transition-transform group-hover:scale-105 bg-[#0d3b8e] border border-white/25"
                          />
                          {unreadMordCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#dc143c] text-[10px] font-extrabold text-white flex items-center justify-center shadow ring-2 ring-slate-900">
                              {unreadMordCount}
                            </span>
                          )}
                        </div>
                      ) : isPlayStore ? (
                        <div className="relative h-12 w-12">
                          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-md transition-transform group-hover:scale-105 border border-slate-200">
                            <svg viewBox="0 0 24 24" className="w-7 h-7" aria-hidden="true">
                              <path fill="#00d2ff" d="M4.8 3.2c-.3.2-.5.6-.5 1.1v15.4c0 .5.2.9.5 1.1l8.6-8.8L4.8 3.2z" />
                              <path fill="#00f076" d="M13.4 12 4.8 3.2c.4-.2 1-.2 1.6.2l9.9 5.7L13.4 12z" />
                              <path fill="#ff3a44" d="M13.4 12l2.9 2.9-9.9 5.7c-.6.4-1.2.4-1.6.2L13.4 12z" />
                              <path fill="#ffce00" d="M16.3 9.1 19.6 11c.8.5.8 1.5 0 2l-3.3 1.9L13.4 12l2.9-2.9z" />
                            </svg>
                          </div>
                          {uninstalledPlayAlerts > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-[10px] font-extrabold text-slate-950 flex items-center justify-center shadow ring-2 ring-slate-900">
                              {uninstalledPlayAlerts > 9 ? '9+' : uninstalledPlayAlerts}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div
                          className={`relative flex h-12 w-12 items-center justify-center rounded-2xl shadow-md transition-transform group-hover:scale-105 ${app.tileBg}`}
                        >
                          <Icon className="w-5 h-5" />
                          {pendingCourtCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#dc143c] text-[10px] font-extrabold text-white flex items-center justify-center shadow ring-2 ring-slate-900">
                              {pendingCourtCount}
                            </span>
                          )}
                          {unreadEncryptedCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400 text-[10px] font-extrabold text-slate-950 flex items-center justify-center shadow ring-2 ring-slate-900 animate-pulse">
                              {unreadEncryptedCount}
                            </span>
                          )}
                          {unreadRentalCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[10px] font-extrabold text-slate-950 flex items-center justify-center shadow ring-2 ring-slate-900 animate-pulse">
                              {unreadRentalCount}
                            </span>
                          )}
                          {healthAlertCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-[10px] font-extrabold text-white flex items-center justify-center shadow ring-2 ring-slate-900">
                              {healthAlertCount}
                            </span>
                          )}
                          {p2pInquiriesCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[10px] font-extrabold text-slate-950 flex items-center justify-center shadow ring-2 ring-slate-900">
                              {p2pInquiriesCount}
                            </span>
                          )}
                          {unreadDatingCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[10px] font-extrabold text-rose-600 flex items-center justify-center shadow ring-2 ring-rose-600">
                              {unreadDatingCount}
                            </span>
                          )}
                          {myCompanyAlertCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[10px] font-extrabold text-slate-950 flex items-center justify-center shadow ring-2 ring-slate-900">
                              {myCompanyAlertCount > 9 ? '9+' : myCompanyAlertCount}
                            </span>
                          )}
                        </div>
                      )}
                      <span
                        className={`text-[10px] font-medium truncate w-full text-center ${
                          wallpaper.isLight ? 'text-[#0F172A]' : 'text-slate-100 drop-shadow-xs'
                        }`}
                      >
                        {app.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hardware Performance & Battery Tip */}
            <div
              className={`relative z-10 mt-3 pt-2 border-t flex items-center justify-between gap-2 text-[10px] ${
                wallpaper.isLight
                  ? 'border-slate-300/70 text-[#475569]'
                  : 'border-white/15 text-slate-300'
              }`}
            >
              <span className="font-mono tabular-nums truncate">
                Lag: {phone.openLagMs} ms · {formatPhoneBatteryMinutes(phone.batteryLifeMinutes)} · {phone.chargeWatts}W
              </span>
              <button
                type="button"
                onClick={() => openAppOrPlayStore('store')}
                className={`hover:underline cursor-pointer shrink-0 font-semibold ${
                  wallpaper.isLight ? 'text-emerald-700' : 'text-emerald-400'
                }`}
              >
                {isPhoneAppInstalled('store') ? 'Sklep GSM' : 'Sklep Play'}
              </button>
            </div>
          </div>
        )}

        {activeApp === 'bank' && <PhoneBankApp save={save} onUpdateSave={onUpdateSave} />}

        {activeApp === 'mobywatel' && (
          <PhoneMObywatelApp
            save={save}
            onUpdateSave={onUpdateSave}
            onOpenMordApp={() => openAppOrPlayStore('mord')}
          />
        )}

        {activeApp === 'mord' && (
          <PhoneMordApp
            save={save}
            onUpdateSave={onUpdateSave}
            onAdvanceTime={onAdvanceTime}
          />
        )}

        {activeApp === 'msad' && (
          <PhoneMSadApp
            save={save}
            onUpdateSave={onUpdateSave}
            onAdvanceTime={onAdvanceTime}
          />
        )}

        {activeApp === 'health' && (
          <PhoneHealthApp save={save} onUpdateSave={onUpdateSave} />
        )}

        {activeApp === 'substances' && (
          <PhoneSubstancesApp
            save={save}
            onUpdateSave={onUpdateSave}
            onBack={() => navigateAppWithHardwarePerf('home', 'back')}
            onOpenAnonMarket={() => {
              setBrowserInitialSite('__szaryrynek__');
              navigateAppWithHardwarePerf('browser', 'push');
            }}
            onOpenHealthPanel={onOpenHealthPanel}
          />
        )}

        {activeApp === 'trading' && (
          <div className="h-full overflow-y-auto p-2.5 bg-[#F1F5F9] dark:bg-[#0B1120]">
            <TradingView
              save={save}
              onUpdateSave={onUpdateSave}
              onAdvanceDay={() => onAdvanceTime?.(1, 'Sesja giełdowa: +1 dzień')}
            />
          </div>
        )}

        {activeApp === 'casino' && (
          <div className="h-full overflow-y-auto bg-[#111335]">
            <CasinoView
              save={save}
              onUpdateSave={onUpdateSave}
              onNavigate={() => navigateAppWithHardwarePerf('home', 'home')}
            />
          </div>
        )}

        {(activeApp === 'phone' || activeApp === 'messages') && (
          <PhoneCommsApp
            mode={activeApp}
            save={save}
            onUpdateSave={onUpdateSave}
            initialTarget={pendingTarget}
            onClearInitialTarget={() => setPendingTarget(null)}
          />
        )}

        {activeApp === 'encrypted_chat' && (
          <PhoneEncryptedChatApp
            save={save}
            onUpdateSave={onUpdateSave}
            onRunStarted={handleClosePhone}
          />
        )}

        {activeApp === 'olx' && (
          <PhoneOlxApp
            save={save}
            onUpdateSave={onUpdateSave}
            onOpenContact={handleOpenContactFromOlx}
            onInspectOlxIn3D={(listing) => {
              onInspectOlxIn3D(listing);
              handleClosePhone();
            }}
          />
        )}

        {activeApp === 'my_vehicles' && (
          <PhoneMyVehiclesApp save={save} onUpdateSave={onUpdateSave} />
        )}

        {activeApp === 'autoshare' && (
          <div className="h-full overflow-hidden">
            <CarRentalHostModal
              save={save}
              onUpdateSave={onUpdateSave}
              onClose={() => navigateAppWithHardwarePerf('home', 'back')}
              embedded
            />
          </div>
        )}

        {activeApp === 'properties' && (
          <PhonePropertiesApp
            save={save}
            onUpdateSave={onUpdateSave}
            playerPos={save.parkedVehiclePos ?? { x: 20400, y: 19780 }}
          />
        )}

        {activeApp === 'my_company' && (
          <PhoneMyCompanyApp
            save={save}
            onUpdateSave={onUpdateSave}
            playerPos={save.parkedVehiclePos ?? { x: 20400, y: 19780 }}
          />
        )}

        {activeApp === 'browser' && (
          <PhoneBrowserShowroomApp
            save={save}
            phone={phone}
            initialSite={browserInitialSite}
            onUpdateSave={onUpdateSave}
            onOpenContact={handleOpenContactFromOlx}
            onOpenShowroomConfigurator={(modelId) => {
              onOpenShowroomConfigurator(modelId);
              handleClosePhone();
            }}
            onOpenUberApp={() => {
              setBrowserInitialSite(null);
              openAppOrPlayStore('uber', 'push');
            }}
          />
        )}

        {activeApp === 'store' && (
          <PhoneStoreApp
            save={save}
            onUpdateSave={onUpdateSave}
            initialTab={storeInitialTab}
          />
        )}
        {activeApp === 'weather' && <PhoneWeatherApp save={save} />}
        {activeApp === 'calculator' && <PhoneCalculatorApp />}
        {activeApp === 'radio' && <PhoneRadioApp />}
        {activeApp === 'notes' && <PhoneNotesApp save={save} onUpdateSave={onUpdateSave} />}
        {activeApp === 'gallery' && (
          <PhoneGalleryApp
            save={save}
            onUpdateSave={onUpdateSave}
            onOpenInstagram={() => navigateAppWithHardwarePerf('instagram', 'push')}
          />
        )}
        {activeApp === 'camera' && (
          <PhoneCameraApp
            save={save}
            onUpdateSave={onUpdateSave}
            onOpenInstagram={() => navigateAppWithHardwarePerf('instagram', 'push')}
            onOpenGallery={() => navigateAppWithHardwarePerf('gallery', 'push')}
          />
        )}
        {activeApp === 'instagram' && (
          <PhoneInstagramApp save={save} onUpdateSave={onUpdateSave} />
        )}
        {activeApp === 'dating' && (
          <PhoneDatingPortalApp
            save={save}
            onUpdateSave={onUpdateSave}
            onOpenExternalComms={(jump) => {
              setPendingTarget({
                id: `dating_${jump.profileId}`,
                contactName: jump.name,
                phoneNumber: jump.phoneNumber,
                role: 'dating_contact',
                datingProfileId: jump.profileId,
              });
              navigateAppWithHardwarePerf(jump.mode, 'push');
            }}
          />
        )}
        {activeApp === 'uber' && (
          <PhoneUberDriverApp
            save={save}
            onUpdateSave={onUpdateSave}
            onClosePhone={handleClosePhone}
            onOpenDriverPortal={() => {
              setBrowserInitialSite('__uberdrive__');
              navigateAppWithHardwarePerf('browser', 'push');
            }}
            onOpenUberCarRental={() => {
              setBrowserInitialSite('__autolokale_uber__');
              navigateAppWithHardwarePerf('browser', 'push');
            }}
          />
        )}
        {activeApp === 'uberfood' && (
          <PhoneUberFoodApp save={save} onUpdateSave={onUpdateSave} />
        )}
        {activeApp === 'news' && <PhoneNewsApp save={save} />}
        {activeApp === 'settings' && (
          <PhoneSettingsApp
            save={save}
            theme={theme}
            onChangeTheme={onChangeTheme}
            onUpdateSave={onUpdateSave}
            onOpenGsmService={() => {
              setStoreInitialTab('service');
              openAppOrPlayStore('store', 'push');
            }}
          />
        )}
        {activeApp === 'playstore' && (
          <PhonePlayStoreApp
            save={save}
            catalog={PLAY_STORE_CATALOG}
            highlightAppId={playStoreHighlightApp}
            unreadCountsByApp={{
              encrypted_chat: getUnreadSmugglingOffersCount(save),
              dating: getUnreadDatingMatchesCount(save),
              mord: getUnreadMordNotificationsCount(save),
              msad: getPendingCourtCases(save).length,
              autoshare: ensureP2PRentalState(save).inquiries.length,
            }}
            onClearHighlight={() => setPlayStoreHighlightApp(null)}
            onUpdateSave={onUpdateSave}
            onOpenApp={(appId) => {
              const target = appId as PhoneAppId;
              if (target === 'store') setStoreInitialTab('shop');
              if (target === 'browser') setBrowserInitialSite(null);
              setPlayStoreHighlightApp(null);
              navigateAppWithHardwarePerf(target, 'push');
            }}
          />
        )}
          </motion.div>
        </AnimatePresence>
        </div>
      </div>

      {/* Bottom Navigation Bar (< Wstecz | 🏠 Pulpit | ⚙️ Ustawienia) */}
      <div className="flex items-center justify-around py-2 bg-slate-950 text-slate-300 border-t border-slate-800 shrink-0">
        <button
          type="button"
          disabled={isBatteryDead}
          onClick={handleBackNavigation}
          className="inline-flex items-center gap-1 px-3 py-1 text-[11px] hover:text-white disabled:opacity-40 cursor-pointer whitespace-nowrap"
          title="Wróć do poprzedniego ekranu"
        >
          <ChevronLeft className="w-4 h-4" />
          Wstecz
        </button>
        <button
          type="button"
          disabled={isBatteryDead}
          onClick={() => navigateAppWithHardwarePerf('home', 'home')}
          className={`inline-flex items-center gap-1 px-3 py-1 text-[11px] hover:text-white disabled:opacity-40 cursor-pointer whitespace-nowrap ${
            activeApp === 'home' ? 'text-white font-semibold' : ''
          }`}
          title="Pulpit"
        >
          <Home className="w-4 h-4" />
          Pulpit
        </button>
        <button
          type="button"
          disabled={isBatteryDead}
          onClick={() => navigateAppWithHardwarePerf('settings', 'push')}
          className={`inline-flex items-center gap-1 px-3 py-1 text-[11px] hover:text-white disabled:opacity-40 cursor-pointer whitespace-nowrap ${
            activeApp === 'settings' ? 'text-sky-400 font-semibold' : ''
          }`}
          title="Ustawienia telefonu i motywu"
        >
          <Settings className="w-4 h-4" />
          Ustawienia
        </button>
      </div>
    </div>
  );

  const isInCar = playerZone === 'auto' || Boolean(save.activeDrive?.isDriving);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {confiscated ? null : !isOpen ? (
        <motion.div
          key="phone-dock-closed"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 8 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1, transition: { duration: 0.1 } }
              : { opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.08 } }
              : { opacity: 0, scale: 0.9, y: 8, transition: { duration: 0.13, ease: [0.4, 0, 1, 1] } }
          }
          className={`fixed z-40 flex flex-col items-end gap-1 ${
            isInCar ? 'bottom-[178px] sm:bottom-[192px] right-1.5 sm:right-2' : 'bottom-3 right-2.5'
          }`}
        >
        {canChargeHere && playerZone !== 'auto' && batteryRounded < maxChargeCap && (
          <button
            type="button"
            onClick={handleToggleCharging}
            title={
              isCharging
                ? 'Odłącz ładowarkę (przejdź w tryb czuwania)'
                : playerZone === 'budynek'
                  ? `Podłącz ładowarkę w budynku (${phone.chargeWatts}W)`
                  : `Podłącz ładowarkę w mieszkaniu (${phone.chargeWatts}W)`
            }
            className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[9px] font-bold shadow-md border cursor-pointer transition-colors whitespace-nowrap ${
              isCharging
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50'
                : 'bg-slate-900/95 hover:bg-slate-800 text-amber-300 border-slate-700'
            }`}
          >
            {isCharging ? (
              <>
                <Zap className="w-2.5 h-2.5 fill-current" />
                Odłącz
              </>
            ) : (
              <>
                <Plug className="w-2.5 h-2.5" />
                {playerZone === 'budynek' ? 'Ładuj (budynek)' : 'Ładuj'}
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          title={
            isCharging
              ? `Otwórz Smartfon (${phone.name} — ${activePhoneColor.name}) · Ładowanie ${batteryRounded}% (${phone.chargeWatts}W)`
              : `Otwórz Smartfon (${phone.name} — ${activePhoneColor.name}) · Czuwanie ${batteryRounded}%`
          }
          aria-label="Otwórz Smartfon"
          className={`group flex flex-col items-center gap-0.5 rounded-xl bg-slate-900/95 dark:bg-slate-100/95 text-white dark:text-slate-950 shadow-lg border-2 hover:scale-105 transition-transform cursor-pointer ${
            isInCar ? 'p-1 min-w-[44px]' : 'p-1.5 min-w-[50px]'
          }`}
          style={{ borderColor: activePhoneColor.frameBorderColor }}
        >
          <div
            className="relative flex h-8 w-8 items-center justify-center rounded-lg text-white border"
            style={{
              background: activePhoneColor.frameBgCss,
              borderColor: activePhoneColor.frameBorderColor,
            }}
          >
            <Smartphone className="w-4 h-4" />
            {isCharging && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow">
                <Zap className="w-2 h-2 fill-current" />
              </span>
            )}
            {!isCharging && batteryRounded <= 15 && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500 text-white shadow">
                <BatteryWarning className="w-2 h-2" />
              </span>
            )}
            {getPendingCourtCases(save).length > 0 && (
              <span className="absolute -top-1 -left-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-[#dc143c] text-[8px] font-extrabold text-white flex items-center justify-center shadow ring-1 ring-slate-900">
                {getPendingCourtCases(save).length}
              </span>
            )}
            {(Object.values(save.aiThreads || {}).some((t) => t.role === 'rental_agency' && t.unread) ||
              (save.automotivePortals?.rentalHistory || []).some(
                (c) => (c.damageBillPln ?? 0) > 0 && !c.damageBillPaid
              )) && (
              <span
                className="absolute -bottom-1 -left-1 min-w-[14px] h-3.5 px-1 rounded-full bg-amber-400 text-[8px] font-black text-slate-950 flex items-center justify-center shadow ring-1 ring-slate-900 animate-pulse"
                title="Nowa wiadomość / rozliczenie wynajmu"
              >
                SMS
              </span>
            )}
            {hasAnyPhonePhase && (
              <span
                className={`absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-full ring-1 ring-slate-950 animate-pulse ${
                  !hasPsychoFx
                    ? subVis.amphetamineIntensity > 0.01
                      ? 'bg-cyan-400'
                      : hasCannabisFx
                        ? 'bg-emerald-400'
                        : intoxLevel >= 55
                          ? 'bg-rose-500'
                          : 'bg-amber-400'
                    : ''
                }`}
                style={
                  hasPsychoFx && psyFxNow.dominantProfile
                    ? { backgroundColor: psyFxNow.dominantProfile.accentHex }
                    : undefined
                }
                title={
                  hasPsychoFx && psyFxNow.activeList[0]
                    ? `${psyFxNow.activeList[0].name} • ${psyFxNow.dominantPhaseLabel}`
                    : activeSubstanceBadge?.label || intoxBadge.label
                }
              />
            )}
          </div>
          {isCharging ? (
            <div className="flex flex-col items-center gap-0.5 w-full">
              <span className="text-[9px] font-mono font-semibold leading-none text-emerald-400 dark:text-emerald-700 tabular-nums whitespace-nowrap">
                ⚡{batteryRounded}%
              </span>
              <div className="w-full h-1 rounded-full bg-slate-700 dark:bg-slate-300 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 dark:bg-emerald-600 transition-all duration-200"
                  style={{ width: `${batteryRounded}%` }}
                />
              </div>
            </div>
          ) : (
            <span
              className={`text-[9px] font-mono font-semibold leading-none tabular-nums whitespace-nowrap ${
                batteryRounded <= 15
                  ? 'text-rose-400 dark:text-rose-600'
                  : batteryRounded <= 35
                    ? 'text-amber-300 dark:text-amber-700'
                    : 'text-slate-200 dark:text-slate-800'
              }`}
            >
              {batteryRounded}%
            </span>
          )}
        </button>
        </motion.div>
      ) : isMinimized ? (
        <motion.div
          key="phone-minimized"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 12 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1, transition: { duration: 0.1 } }
              : { opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.08 } }
              : { opacity: 0, scale: 0.92, y: 10, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }
          }
          className="fixed z-50 rounded-2xl border-[2.5px] bg-slate-900 shadow-2xl overflow-hidden flex flex-col"
        style={{
          left: `${miniPos.x}px`,
          top: `${miniPos.y}px`,
          width: `${MINI_WIDTH}px`,
          height: `${MINI_HEIGHT}px`,
          borderColor: activePhoneColor.miniBorderColor,
          boxShadow: activePhoneColor.frameGlowCss
            ? `${activePhoneColor.frameGlowCss}, 0 20px 35px rgba(0,0,0,0.45)`
            : undefined,
        }}
      >
        {/* Draggable Top Handle Bar */}
        <div
          onPointerDown={handleStartDrag}
          className={`h-8 shrink-0 px-2 border-b border-white/15 flex items-center justify-between gap-1 text-white select-none touch-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{ background: activePhoneColor.miniHeaderBg }}
          title={`Przeciągnij okno · ${phone.name} (${activePhoneColor.name})`}
        >
          <div className="flex items-center gap-1 min-w-0">
            <GripHorizontal className="w-3.5 h-3.5 text-white/70 shrink-0" />
            <span
              className="h-2.5 w-2.5 rounded-full border border-white/50 shrink-0"
              style={{ background: activePhoneColor.swatchCss }}
            />
            <span className="text-[10px] font-semibold truncate">{phone.name}</span>
          </div>

          <div
            className="flex items-center gap-1 shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {canChargeHere ? (
              <button
                type="button"
                disabled={batteryRounded >= maxChargeCap && !isCharging}
                onClick={handleToggleCharging}
                title={
                  isCharging
                    ? 'Odłącz ładowarkę'
                    : batteryRounded >= maxChargeCap
                      ? maxChargeCap < 100
                        ? `Maks. ładowanie ${maxChargeCap}% (słaba bateria — Serwis GSM)`
                        : 'Bateria pełna (100%)'
                      : playerZone === 'auto'
                        ? 'Podłącz ładowarkę w aucie'
                        : playerZone === 'budynek'
                          ? `Podłącz ładowarkę w budynku (${phone.chargeWatts}W)`
                          : `Podłącz ładowarkę w mieszkaniu (${phone.chargeWatts}W)`
                }
                aria-label="Przełącz ładowarkę"
                className={`h-6 px-1.5 rounded-md text-[10px] font-mono font-bold flex items-center gap-0.5 cursor-pointer transition-colors disabled:opacity-60 ${
                  isCharging
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                <Zap className={`w-2.5 h-2.5 ${isCharging ? 'fill-current' : ''}`} />
                {batteryRounded}%
              </button>
            ) : (
              <span className="h-6 px-1.5 rounded-md bg-slate-800/80 text-[10px] font-mono font-semibold text-slate-300 flex items-center">
                {batteryRounded}%
              </span>
            )}
            <button
              type="button"
              onClick={() => onToggleMinimized(false)}
              title="Powiększ telefon"
              aria-label="Powiększ telefon"
              className="h-6 w-6 rounded-md bg-slate-800 hover:bg-sky-600 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={handleClosePhone}
              title="Schowaj telefon"
              aria-label="Schowaj telefon"
              className="h-6 w-6 rounded-md bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Live Scaled Interactive Viewport */}
        <div className="relative flex-1 overflow-hidden bg-slate-950">
          <div
            className="flex flex-col"
            style={{
              width: `${MINI_SCREEN_INNER_W}px`,
              height: `${MINI_SCREEN_INNER_H}px`,
              transform: `scale(${MINI_SCALE})`,
              transformOrigin: 'top left',
            }}
          >
            {renderInnerDisplay(true)}
          </div>
        </div>
        </motion.div>
      ) : (
        <motion.div
          key="phone-open"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1, transition: { duration: 0.1 } }
              : { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.08 } }
              : { opacity: 0, y: 16, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }
          }
          className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2"
        >
          <div
            className="flex flex-col items-end gap-2 transition-transform duration-200"
            style={{
              transform: phoneScaleFactor < 1 ? `scale(${phoneScaleFactor})` : undefined,
              transformOrigin: 'bottom right',
            }}
          >
      {/* Top Quick Controls above Phone Bezel */}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {phone.foldable && (
          <button
            type="button"
            onClick={() => setUnfolded((u) => !u)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-white dark:text-slate-900 shadow-md cursor-pointer whitespace-nowrap"
          >
            {unfolded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {unfolded ? 'Złóż' : 'Rozłóż'}
          </button>
        )}
        <button
          type="button"
          onClick={handleEnterMinimized}
          title="Zminimalizuj telefon do pływającego okna"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-md cursor-pointer whitespace-nowrap"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          Minimalizuj
        </button>
        {canChargeHere && (
          <button
            type="button"
            disabled={batteryRounded >= maxChargeCap && !isCharging}
            onClick={handleToggleCharging}
            title={
              isCharging
                ? 'Odłącz ładowarkę'
                : batteryRounded >= maxChargeCap && maxChargeCap < 100
                  ? `Bateria zablokowana na ${maxChargeCap}% — wymagana wymiana w Serwisie GSM`
                  : playerZone === 'auto'
                    ? 'Ładuj telefon w aucie'
                    : playerZone === 'budynek'
                      ? `Podłącz ładowarkę w budynku (${phone.chargeWatts}W)`
                      : `Podłącz ładowarkę (${phone.chargeWatts}W)`
            }
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium shadow-md cursor-pointer whitespace-nowrap disabled:opacity-55 transition-colors ${
              isCharging
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 ${isCharging ? 'fill-current' : ''}`} />
            {isCharging
              ? `Ładuje (${playerZone === 'auto' ? 'Auto' : playerZone === 'budynek' ? 'Budynek' : `${phone.chargeWatts}W`})`
              : batteryRounded >= maxChargeCap && maxChargeCap < 100
                ? `Limit ${maxChargeCap}%`
                : playerZone === 'auto'
                  ? 'Ładuj w aucie'
                  : playerZone === 'budynek'
                    ? `Ładuj w budynku (${phone.chargeWatts}W)`
                    : `Ładuj (${phone.chargeWatts}W)`}
          </button>
        )}
        {canChargeHere && !isCharging && batteryRounded < maxChargeCap ? (
          <button
            type="button"
            onClick={handleClosePhoneAndCharge}
            title={
              playerZone === 'auto'
                ? 'Schowaj telefon i ładuj w aucie'
                : playerZone === 'budynek'
                  ? 'Schowaj telefon i podłącz ładowarkę w budynku'
                  : 'Schowaj telefon i podłącz ładowarkę'
            }
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-md cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            Schowaj i ładuj
          </button>
        ) : null}
        <button
          type="button"
          onClick={handleClosePhone}
          title={isCharging ? 'Schowaj telefon (ładowanie aktywne)' : 'Schowaj telefon (tryb czuwania)'}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-white shadow-md hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          <X className="w-3.5 h-3.5" />
          Schowaj
        </button>
      </div>

      {/* Hardware Smartphone Shell (with chosen Back Cover Color Frame Accent) */}
      <div
        className={`${containerWidthClass} h-[min(78vh,650px)] transition-[width] duration-300 flex flex-col ${frameOuterClass}`}
        style={{
          background: activePhoneColor.frameBgCss,
          borderColor: activePhoneColor.frameBorderColor,
          boxShadow: activePhoneColor.frameGlowCss
            ? `${activePhoneColor.frameGlowCss}, 0 25px 50px -12px rgba(0,0,0,0.65)`
            : undefined,
        }}
      >
        {renderInnerDisplay(false)}
      </div>

      {openVictimPhoneOverlay && (
        <StolenVictimPhoneModal
          save={save}
          onUpdateSave={onUpdateSave}
          onClose={() => setOpenVictimPhoneOverlay(false)}
        />
      )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
