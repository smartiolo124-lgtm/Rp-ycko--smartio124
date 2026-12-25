import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  Check,
  Dumbbell,
  ExternalLink,
  Heart,
  Laptop,
  MessageSquare,
  Newspaper,
  Package,
  Search,
  Send,
  Shirt,
  ShoppingBag,
  ShieldAlert,
  Star,
  ThumbsUp,
  Truck,
} from 'lucide-react';
import { formatPLN, formatWeekdayPL, getExactAge } from '../../game/catalog';
import {
  askParentsToBuyItem,
  buyDarknetFirearmItem,
  getCryptoCardState,
  getPlayerBackpack,
  toggleEquipMilitariaItem,
} from '../../game/engine';
import { DARKNET_FIREARM_ITEMS, MAX_BACKPACK_CAPACITY } from '../../game/realEstate';
import {
  buyWholesaleContraband,
  getWholesaleLoads,
  getWholesaleTotals,
  WHOLESALE_CONCEALMENT_RATE,
  WHOLESALE_CONTRABAND_OFFERS,
} from '../../game/borderAndWholesale';
import {
  ELECTRONICS_CATALOG,
  getGameAbsoluteMinutes,
  getOnlineOrderStatusSummary,
  getPlayerElectronics,
  getPlayerHomeGym,
  HOME_GYM_CATALOG,
  isModularClothingOwned,
  MODULAR_BOTTOMS,
  MODULAR_CLOTHING_TIER_META,
  MODULAR_SHOES,
  MODULAR_TOPS,
  placeOnlineStoreOrder,
  type ModularClothingItem,
} from '../../game/mallAndWardrobe';
import type {
  BrowserForumComment,
  ModularClothingSlot,
  ModularClothingTier,
  OnlineOrderItemKind,
  SaveGame,
} from '../../game/types';
import { PhoneAnonMarketSite } from './PhoneAnonMarketSite';

export type NewBrowserSiteKey =
  | '__electronet__'
  | '__domowasila__'
  | '__modamix__'
  | '__lumpexonline__'
  | '__kuriermiejski__'
  | '__fitforma__'
  | '__finanseplus__'
  | '__miastoforum__'
  | '__testlab__'
  | '__darkguns__'
  | '__szaryrynek__';

export const NEW_BROWSER_SITE_URLS: Record<NewBrowserSiteKey, string> = {
  __electronet__: 'https://electronet.pl/sklep',
  __domowasila__: 'https://domowasila.pl/sprzet',
  __modamix__: 'https://modamix.pl/kolekcja',
  __lumpexonline__: 'https://lumpexonline.pl/okazje',
  __kuriermiejski__: 'https://kuriermiejski.pl/wiadomosci',
  __fitforma__: 'https://fitforma.pl/trening-i-zdrowie',
  __finanseplus__: 'https://finanseplus.pl/kalkulatory',
  __miastoforum__: 'https://miastoforum.pl/watki',
  __testlab__: 'https://testlab.pl/recenzje',
  __darkguns__: 'http://arsenal7x.onion/czarny-rynek-broni',
  __szaryrynek__: 'http://cichy-rynek.local',
};

export function isNewBrowserSiteKey(val: string | null): val is NewBrowserSiteKey {
  return Boolean(val && val in NEW_BROWSER_SITE_URLS);
}

interface PhoneBrowserWebsitesProps {
  siteKey: NewBrowserSiteKey;
  save: SaveGame;
  onUpdateSave?: (next: SaveGame) => void;
  onNavigate: (siteKey: string) => void;
}

interface StaticForumPost {
  id: string;
  author: string;
  badge: string;
  topic: string;
  title: string;
  body: string;
  baseLikes: number;
  timeAgo: string;
}

const STATIC_FORUM_POSTS: StaticForumPost[] = [
  {
    id: 'post_amber_mall',
    author: 'Kuba_Bursztyn',
    badge: 'Lokalny bywalec',
    topic: 'Miasto',
    title: 'Galeria Amber Mall w Nowym Mieście przeszła totalną rozbudowę!',
    body: 'Właśnie byłem w Amber Mall — otworzyli pełny dział elektroniki z powerbankami i PC, strefę siłowni domowej i ogromne sklepy z bluzami, spodniami i butami. Jak nie chce Ci się jechać, wszystko zamówisz też przez ElectroNet.pl albo ModaMix.pl z kurierem prosto pod drzwi domu.',
    baseLikes: 42,
    timeAgo: '2 godz. temu',
  },
  {
    id: 'post_powerbank',
    author: 'MarekKurier_InPost',
    badge: 'Kurier PRO',
    topic: 'Porady',
    title: 'Powerbank 20 000 mAh to najlepszy zakup za pierwsze 159 zł',
    body: 'Na długich trasach InPost telefon zawsze padał w połowie dnia. Z powerbankiem klikasz jedno ładowanie na pasku telefonu i masz +40% baterii w sekundę, nawet na środku trasy bez gniazdka!',
    baseLikes: 31,
    timeAgo: '5 godz. temu',
  },
  {
    id: 'post_home_gym',
    author: 'GosiaFit99',
    badge: 'Trenerka',
    topic: 'Trening',
    title: 'Drążek + hantle w domu zwracają się szybciej niż karnet',
    body: 'Na start wystarczy mata albo drążek za 99 zł z DomowaSila.pl. Ćwiczysz za 0 zł kiedy chcesz, bez dojazdów, a energia i nastrój lecą w górę.',
    baseLikes: 27,
    timeAgo: 'Wczoraj',
  },
  {
    id: 'post_thrift_drip',
    author: 'VintedHunter',
    badge: 'Łowca okazji',
    topic: 'Moda',
    title: 'Jak złożyć stylówkę z bonusem za grosze? Sprawdź LumpexOnline.pl',
    body: 'Nie musisz od razu wydawać 20 tys. zł na płaszcz z kaszmiru. Nawet w używanych ciuchach możesz dobrać 3 spójne elementy (np. cały street lub cały smart), a system da Ci dodatkowy bonus spójności!',
    baseLikes: 19,
    timeAgo: '2 dni temu',
  },
];

interface ProductReviewEntry {
  id: string;
  category: 'Elektronika' | 'Siłownia domowa' | 'Moda';
  title: string;
  rating: number;
  priceLabel: string;
  verdict: string;
  pros: string;
  cons: string;
  targetSite: NewBrowserSiteKey;
}

const TESTLAB_REVIEWS: ProductReviewEntry[] = [
  {
    id: 'rev_pb_20k',
    category: 'Elektronika',
    title: 'PowerBank FastCharge 20 000 mAh',
    rating: 4.9,
    priceLabel: '159 zł',
    verdict: 'Złoty środek dla kierowców i kurierów. Daje aż 4 pełne doładowania z kieszeni.',
    pros: 'Niska cena, szybkie podbicie baterii w drodze, ładowanie w domu za darmo',
    cons: 'Trochę cięższy od wersji kieszonkowej 10k',
    targetSite: '__electronet__',
  },
  {
    id: 'rev_laptop_pro',
    category: 'Elektronika',
    title: 'Laptop NovaBook Pro 16" OLED',
    rating: 4.8,
    priceLabel: '5 890 zł',
    verdict: 'Świetna maszyna do zleceń zdalnych z domu — generuje solidny dochód bez wychodzenia.',
    pros: 'Wysoka stawka za zlecenia zdalne, +22 prestiżu, błyskawiczne kursy',
    cons: 'Kosztuje więcej niż budżetowy laptop studencki',
    targetSite: '__electronet__',
  },
  {
    id: 'rev_pc_titan',
    category: 'Elektronika',
    title: 'Stacja PC Titan RTX 5090 Workstation',
    rating: 5.0,
    priceLabel: '19 900 zł',
    verdict: 'Absolutny król domowego biura. Najwyższe zarobki online i maksymalny relaks po pracy.',
    pros: 'Topowe zlecenia IT/AI, ogromny boost nastroju w grach, +65 prestiżu',
    cons: 'Wysoka cena zakupu na wczesnym etapie kariery',
    targetSite: '__electronet__',
  },
  {
    id: 'rev_pullup',
    category: 'Siłownia domowa',
    title: 'Drążek rozporowy do futryny ProGrip',
    rating: 4.7,
    priceLabel: '99 zł',
    verdict: 'Najwyższy stosunek ceny do efektów treningowych w całym katalogu.',
    pros: 'Tani, bezpłatne treningi o każdej porze, solidny zastrzyk zdrowia',
    cons: 'Mniejszy bonus siły niż pełna klatka Power Rack',
    targetSite: '__domowasila__',
  },
  {
    id: 'rev_powerrack',
    category: 'Siłownia domowa',
    title: 'Klatka Power Rack + Sztanga 160 kg',
    rating: 4.9,
    priceLabel: '4 890 zł',
    verdict: 'Profesjonalna siłownia w Twoim mieszkaniu — zastępuje klub fitness na stałe.',
    pros: 'Najmocniejszy trening siłowy w domu, +28 prestiżu',
    cons: 'Wymaga większego budżetu na start',
    targetSite: '__domowasila__',
  },
  {
    id: 'rev_lumpex',
    category: 'Moda',
    title: 'Kolekcja Second-Hand (LumpexOnline.pl)',
    rating: 4.6,
    priceLabel: '19 – 129 zł',
    verdict: 'Idealny sposób na szybką zmianę wizerunku bez rujnowania konta w mBanku.',
    pros: 'Świetne ceny, autentyczny vintage klimat, szybka dostawa',
    cons: 'Niższy prestiż niż marki premium i luksusowe',
    targetSite: '__lumpexonline__',
  },
  {
    id: 'rev_luxury_fashion',
    category: 'Moda',
    title: 'Kaszmirowe płaszcze & Włoska skóra (ModaMix.pl)',
    rating: 4.9,
    priceLabel: '2 400 – 78 000 zł',
    verdict: 'Potężna przewaga w negocjacjach pensji i na rozprawach w mSĄD.',
    pros: 'Ogromny prestiż, premie do etatu i sądu, bonus za spójny zestaw',
    cons: 'Ceny dla zaawansowanych przedsiębiorców',
    targetSite: '__modamix__',
  },
];

const OrderDeliveryBanner: React.FC<{ save: SaveGame }> = ({ save }) => {
  const summary = useMemo(() => getOnlineOrderStatusSummary(save), [save]);
  const nowAbs = getGameAbsoluteMinutes(save);
  if (summary.readyAtHome.length === 0 && summary.inTransit.length === 0) return null;

  const nextEta =
    summary.inTransit.length > 0
      ? Math.max(
          1,
          Math.min(...summary.inTransit.map((o) => Math.max(1, o.deliverAtTotalMinutes - nowAbs)))
        )
      : 0;

  return (
    <div className="rounded-xl border border-amber-400/45 bg-amber-50/90 dark:bg-amber-950/35 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
      <div className="flex items-center gap-2 min-w-0">
        {summary.readyAtHome.length > 0 ? (
          <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        ) : (
          <Truck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        )}
        <span className="text-slate-800 dark:text-amber-100 leading-snug">
          {summary.readyAtHome.length > 0 ? (
            <>
              <strong>{summary.readyAtHome.length}</strong>{' '}
              {summary.readyAtHome.length === 1 ? 'paczka czeka' : 'paczki czekają'} w domu do odbioru!
            </>
          ) : (
            <>
              W drodze <strong>{summary.inTransit.length}</strong>{' '}
              {summary.inTransit.length === 1 ? 'przesyłka' : 'przesyłki'} (za ~{nextEta} min gry).
            </>
          )}
        </span>
      </div>
    </div>
  );
};

export const PhoneBrowserWebsites: React.FC<PhoneBrowserWebsitesProps> = ({
  siteKey,
  save,
  onUpdateSave,
  onNavigate,
}) => {
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [clothingSlot, setClothingSlot] = useState<ModularClothingSlot>('top');
  const [tierFilter, setTierFilter] = useState<'all' | ModularClothingTier>('all');
  const [elecFilter, setElecFilter] = useState<'all' | 'powerbank' | 'laptop' | 'pc' | 'accessory'>('all');

  // Finance calculators state
  const [loanAmount, setLoanAmount] = useState('50000');
  const [loanMonths, setLoanMonths] = useState('36');
  const [loanApr, setLoanApr] = useState('9.5');
  const [goalAmount, setGoalAmount] = useState('25000');
  const [monthlySave, setMonthlySave] = useState('1800');

  // Forum state
  const [forumDraftTitle, setForumDraftTitle] = useState('');
  const [forumDraftBody, setForumDraftBody] = useState('');
  const [forumTopic, setForumTopic] = useState('Porady');

  // Darknet anonymous gun shop & wholesale contraband state
  const [darkPayMethod, setDarkPayMethod] = useState<'crypto_card' | 'cash'>('crypto_card');
  const [darkSection, setDarkSection] = useState<'guns' | 'wholesale'>('wholesale');
  const [wholesaleConceal, setWholesaleConceal] = useState<boolean>(true);

  const electronics = useMemo(() => getPlayerElectronics(save), [save]);
  const homeGym = useMemo(() => getPlayerHomeGym(save), [save]);
  const orderSummary = useMemo(() => getOnlineOrderStatusSummary(save), [save]);

  const orderedIds = useMemo(() => {
    const set = new Set<string>();
    for (const o of [...orderSummary.inTransit, ...orderSummary.readyAtHome]) {
      for (const it of o.items) set.add(it.itemId);
    }
    return set;
  }, [orderSummary]);

  const isUnderage = useMemo(
    () => getExactAge(save.birthDate, save.currentDate).years < 18,
    [save.birthDate, save.currentDate]
  );

  const handleOrderSingle = (storeName: string, kind: OnlineOrderItemKind, itemId: string) => {
    if (!onUpdateSave) return;
    const res = placeOnlineStoreOrder(save, kind, itemId, 'bank', storeName, siteKey);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      onUpdateSave(res.nextState);
      setFeedback({ type: 'ok', text: res.message || 'Zamówiono z dostawą do domu!' });
    }
  };

  const handleAskParentsOnline = (
    storeName: string,
    kind: OnlineOrderItemKind,
    itemId: string
  ) => {
    if (!onUpdateSave) return;
    const res = askParentsToBuyItem(save, {
      channel: 'online',
      kind,
      itemId,
      storeName,
      storeKey: siteKey,
    });
    if (res.nextState !== save) {
      onUpdateSave(res.nextState);
    }
    setFeedback({ type: res.approved ? 'ok' : 'err', text: res.message });
  };

  // =========================================================================
  // 0. ARSENAL.ONION — ANONYMOUS DARKNET FIREARMS MARKET
  // =========================================================================
  if (siteKey === '__szaryrynek__') {
    return (
      <div className="flex-1 overflow-hidden">
        <PhoneAnonMarketSite
          save={save}
          onUpdateSave={(next) => onUpdateSave?.(next)}
        />
      </div>
    );
  }

  if (siteKey === '__darkguns__') {
    const cryptoState = getCryptoCardState(save);
    const backpack = getPlayerBackpack(save);
    const backpackTotal = backpack.reduce((sum, s) => sum + s.quantity, 0);
    const equippedWeaponId = save.equippedGear?.weaponId ?? null;

    return (
      <div className="flex-1 overflow-y-auto bg-slate-950 p-3 space-y-3 text-slate-100">
        <div className="rounded-xl border border-purple-500/50 bg-gradient-to-br from-slate-900 via-purple-950/50 to-slate-950 p-3 space-y-2 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-7 w-7 rounded-lg bg-purple-600/25 border border-purple-400/50 flex items-center justify-center text-sm shrink-0">
                🧅
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-black text-purple-200 truncate">
                  ARSENAL.ONION · Czarny Rynek Broni Palnej
                </h3>
                <p className="text-[10px] font-mono text-purple-300/80 truncate">
                  Szyfrowanie Tor · Zero logów · Bez rejestracji i mBanku
                </p>
              </div>
            </div>
            <span className="rounded bg-rose-600/25 border border-rose-500/50 px-1.5 py-0.5 text-[9px] font-black text-rose-200 shrink-0">
              NIELEGALNE
            </span>
          </div>

          <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/35 bg-amber-950/35 px-2.5 py-1.5 text-[10px] text-amber-200/90 leading-snug">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Anonimowa giełda <strong>(.onion)</strong>: broń palna oraz{' '}
              <strong>hurtowe partie substancji (2–10 kg)</strong> do przerzutu przez Przejście
              Graniczne Wschód (prosta E30 / A2). Płatność Kartą Krypto BTC lub gotówką przy zrzucie.
            </span>
          </div>

          {/* Section switcher: Firearms vs Wholesale kg smuggling */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDarkSection('guns');
                setFeedback(null);
              }}
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                darkSection === 'guns'
                  ? 'border-purple-400 bg-purple-600/35 text-white'
                  : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:text-slate-200'
              }`}
            >
              🔫 Broń palna
            </button>
            <button
              type="button"
              onClick={() => {
                setDarkSection('wholesale');
                setFeedback(null);
              }}
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                darkSection === 'wholesale'
                  ? 'border-emerald-400 bg-emerald-600/30 text-white'
                  : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:text-slate-200'
              }`}
            >
              📦 Hurt (2–10 kg)
            </button>
          </div>

          {/* Anonymous Payment Selector */}
          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => setDarkPayMethod('crypto_card')}
              className={`rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                darkPayMethod === 'crypto_card'
                  ? 'border-purple-400 bg-purple-600/30 text-white'
                  : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="text-[9px] font-bold uppercase tracking-wider text-purple-300">
                ₿ Karta Krypto BTC
              </div>
              <div className="font-mono text-xs font-black text-white">
                {formatPLN(cryptoState.cryptoBalancePln)}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setDarkPayMethod('cash')}
              className={`rounded-lg border px-2 py-1.5 text-left transition cursor-pointer ${
                darkPayMethod === 'cash'
                  ? 'border-emerald-400 bg-emerald-600/25 text-white'
                  : 'border-slate-800 bg-slate-900/90 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                💵 Gotówka (Zrzut)
              </div>
              <div className="font-mono text-xs font-black text-white">
                {formatPLN(save.cashBalance || 0)}
              </div>
            </button>
          </div>

          <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between">
            <span>Miejsce w plecaku: {backpackTotal}/{MAX_BACKPACK_CAPACITY} szt.</span>
            <span>Brak śladu w historii mBanku ✓</span>
          </div>
        </div>

        {feedback && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200'
                : 'border-rose-500/50 bg-rose-950/60 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {darkSection === 'wholesale' ? (() => {
          const loads = getWholesaleLoads(save);
          const totals = getWholesaleTotals(save);
          const borderStats = save.borderCrossingStats;

          return (
            <div className="space-y-2.5">
              {/* Current Trunk Cargo Card */}
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-emerald-200">
                    🚗 Ładunek w bagażniku: {totals.totalKg} kg
                  </span>
                  {loads.length > 0 && (
                    <span className="font-mono text-[10px] font-black text-amber-300">
                      Pot. sprzedaż: {formatPLN(totals.totalSellMinPln)}–{formatPLN(totals.totalSellMaxPln)}
                    </span>
                  )}
                </div>
                {loads.length > 0 ? (
                  <p className="text-[10px] text-emerald-100/85 leading-snug">
                    Jedź <strong>prostą autostradą A2 / E30 na sam wschód mapy</strong> (za x = 45 000).
                    Przejdź odprawę na <strong>Przejściu Granicznym</strong> i oddaj towar w{' '}
                    <strong>Magazynie Odbioru za granicą</strong> (2,2 km za szlabanem).
                    Szacowane ryzyko wykrycia przy wyrywkowej kontroli:{' '}
                    <strong className="text-rose-300">{totals.effectiveDetectionPct}%</strong>.
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-300/85 leading-snug">
                    Kup hurtową partię (od 2 kg do 10 kg), przewieź ją autem przez Przejście Graniczne
                    na samym wschodzie mapy i zgarnij potężny zysk z jednego przejazdu!
                  </p>
                )}
                {borderStats && borderStats.successfulRuns > 0 && (
                  <div className="text-[9px] font-mono text-emerald-300/80 border-t border-emerald-500/20 pt-1">
                    Udane kursy: {borderStats.successfulRuns} · Przewieziono: {borderStats.totalKgDelivered} kg · Łączny zysk: {formatPLN(borderStats.totalNetProfitPln)}
                  </div>
                )}
              </div>

              {/* Concealment Option Toggle */}
              <button
                type="button"
                onClick={() => setWholesaleConceal((v) => !v)}
                className={`w-full rounded-xl border px-3 py-2 text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                  wholesaleConceal
                    ? 'border-sky-400/70 bg-sky-950/40 text-sky-100'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold">
                    🛡️ Podwójne dno + folia antyzapachowa (+{Math.round(WHOLESALE_CONCEALMENT_RATE * 100)}%)
                  </div>
                  <div className="text-[10px] opacity-80 leading-snug">
                    Obniża szansę wykrycia podczas wyrywkowej kontroli celnej o ponad 40%.
                  </div>
                </div>
                <span className="rounded px-1.5 py-0.5 text-[9px] font-black shrink-0 border border-current">
                  {wholesaleConceal ? 'WŁĄCZONE' : 'WYŁ.'}
                </span>
              </button>

              {/* Bulk kg Offers */}
              <div className="space-y-2">
                {WHOLESALE_CONTRABAND_OFFERS.map((offer) => {
                  const concealCost = wholesaleConceal
                    ? Math.round(offer.buyPricePln * WHOLESALE_CONCEALMENT_RATE)
                    : 0;
                  const totalCost = offer.buyPricePln + concealCost;
                  const minProfit = offer.sellMinPln - totalCost;
                  const maxProfit = offer.sellMaxPln - totalCost;
                  const canAfford =
                    darkPayMethod === 'crypto_card'
                      ? cryptoState.cryptoBalancePln >= totalCost
                      : (save.cashBalance || 0) >= totalCost;

                  return (
                    <div
                      key={offer.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/95 p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm">{offer.icon}</span>
                            <span className="text-xs font-bold text-white">{offer.name}</span>
                            <span className="rounded bg-rose-600/25 border border-rose-500/45 px-1.5 py-0.5 text-[9px] font-black text-rose-200">
                              {offer.badge}
                            </span>
                          </div>
                          <p className="text-[10px] font-mono text-emerald-300 mt-0.5">
                            Sprzedaż za granicą: {formatPLN(offer.sellMinPln)} – {formatPLN(offer.sellMaxPln)}
                          </p>
                          <p className="text-[10px] font-mono text-amber-300">
                            Zysk z 1 przejazdu: +{formatPLN(minProfit)} do +{formatPLN(maxProfit)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono text-xs font-black text-white">
                            {formatPLN(totalCost)}
                          </div>
                          {wholesaleConceal && (
                            <div className="text-[9px] text-sky-300">+{formatPLN(concealCost)} skrytka</div>
                          )}
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-400 leading-snug">{offer.description}</p>
                      <div className="text-[9px] font-mono text-slate-400 flex items-center justify-between">
                        <span>Ryzyko wyrywkowej kontroli: +{offer.basePullOverBonusPct}%</span>
                        <span>Waga: {offer.kg} kg</span>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford || !onUpdateSave}
                        onClick={() => {
                          if (!onUpdateSave) return;
                          const res = buyWholesaleContraband(
                            save,
                            offer.id,
                            darkPayMethod,
                            wholesaleConceal
                          );
                          if (res.error) {
                            setFeedback({ type: 'err', text: res.error });
                          } else {
                            onUpdateSave(res.nextState);
                            setFeedback({ type: 'ok', text: res.message || 'Zamówiono hurt!' });
                          }
                        }}
                        className={`w-full rounded-lg py-1.5 px-2.5 text-[11px] font-black cursor-pointer transition ${
                          canAfford
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {canAfford
                          ? darkPayMethod === 'crypto_card'
                            ? `₿ Zamów ${offer.kg} kg anonimowo (${formatPLN(totalCost)})`
                            : `💵 Odbierz ${offer.kg} kg za gotówkę (${formatPLN(totalCost)})`
                          : `Za mało środków (${formatPLN(totalCost)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })() : (
        <div className="space-y-2">
          {DARKNET_FIREARM_ITEMS.map((item) => {
            const ownedStack = backpack.find((b) => b.itemId === item.id && b.quantity > 0);
            const ownedQty = ownedStack?.quantity ?? 0;
            const isEquipped = equippedWeaponId === item.id;
            const canAfford =
              darkPayMethod === 'crypto_card'
                ? cryptoState.cryptoBalancePln >= item.price
                : (save.cashBalance || 0) >= item.price;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-900/95 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm">{item.icon}</span>
                      <span className="text-xs font-bold text-white">{item.name}</span>
                      {ownedQty > 0 && (
                        <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                          Posiadasz: {ownedQty}
                        </span>
                      )}
                      {isEquipped && (
                        <span className="rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 text-[9px] font-black text-amber-200">
                          ⚡ W RĘKU
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-mono text-purple-300 mt-0.5">
                      {item.caliberLabel}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-black text-emerald-400 shrink-0">
                    {formatPLN(item.price)}
                  </span>
                </div>

                <p className="text-[10px] font-semibold text-rose-300 leading-snug">
                  {item.effectSummary}
                </p>
                <p className="text-[10px] text-slate-400 leading-snug">{item.description}</p>

                <div className="flex items-center gap-1.5 pt-0.5">
                  {ownedQty > 0 && item.militariaSlot === 'lethal_firearm' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!onUpdateSave) return;
                        const eq = toggleEquipMilitariaItem(save, item.id);
                        if (eq.error) {
                          setFeedback({ type: 'err', text: eq.error });
                        } else {
                          onUpdateSave(eq.nextState);
                          setFeedback({ type: 'ok', text: eq.message || '' });
                        }
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                        isEquipped
                          ? 'bg-amber-600 hover:bg-amber-500 text-white'
                          : 'border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      {isEquipped ? 'Schowaj' : 'Wyposaż'}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={!canAfford || !onUpdateSave}
                    onClick={() => {
                      if (!onUpdateSave) return;
                      const res = buyDarknetFirearmItem(save, item.id, 1, darkPayMethod);
                      if (res.error) {
                        setFeedback({ type: 'err', text: res.error });
                      } else {
                        onUpdateSave(res.nextState);
                        setFeedback({ type: 'ok', text: res.message || 'Zamówiono anonimowo!' });
                      }
                    }}
                    className={`flex-1 rounded-lg py-1.5 px-2.5 text-[11px] font-black cursor-pointer transition ${
                      canAfford
                        ? 'bg-purple-600 hover:bg-purple-500 text-white shadow'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {canAfford
                      ? darkPayMethod === 'crypto_card'
                        ? `₿ Kup anonimowo (${formatPLN(item.price)})`
                        : `💵 Kup gotówką (${formatPLN(item.price)})`
                      : `Za mało środków (${formatPLN(item.price)})`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 1. ELECTRONET.PL — ONLINE ELECTRONICS STORE
  // =========================================================================
  if (siteKey === '__electronet__') {
    const items = ELECTRONICS_CATALOG.filter((item) => {
      if (elecFilter !== 'all' && item.category !== elecFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
        <div className="rounded-xl border border-sky-500/30 bg-white dark:bg-slate-900 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Laptop className="w-4 h-4 text-sky-500 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold truncate">ElectroNet.pl</h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Powerbanki, laptopy i PC · Kurier do domu (45 min)
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-sky-600 dark:text-sky-400 shrink-0">
              {formatPLN(save.balance)}
            </span>
          </div>

          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'all', label: 'Wszystko' },
                { id: 'powerbank', label: 'Powerbanki' },
                { id: 'laptop', label: 'Laptopy' },
                { id: 'pc', label: 'Komputery PC' },
                { id: 'accessory', label: 'Akcesoria' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setElecFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                  elecFilter === f.id
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Szukaj np. powerbank, RTX, laptop..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-[11px]"
            />
          </div>
        </div>

        <OrderDeliveryBanner save={save} />

        {feedback && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="space-y-2">
          {items.map((item) => {
            const owned = electronics.ownedIds.includes(item.id);
            const inOrder = orderedIds.has(item.id);
            const shipping = item.price >= 250 ? 0 : 14.99;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {item.icon} {item.brand} {item.name}
                    </p>
                    <p className="text-[10px] text-sky-600 dark:text-sky-400 font-medium mt-0.5">
                      {item.specsSummary}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-bold tabular-nums">{formatPLN(item.price)}</p>
                    <p className="text-[9px] text-slate-400">
                      {shipping === 0 ? 'Dostawa 0 zł' : `+ ${formatPLN(shipping)} kurier`}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {item.description}
                </p>
                {owned ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    <Check className="w-3.5 h-3.5" /> Posiadasz w domu / plecaku
                  </span>
                ) : inOrder ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    <Truck className="w-3.5 h-3.5" /> Zamówione — odbiór w domu
                  </span>
                ) : (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleOrderSingle('ElectroNet.pl', 'electronics', item.id)}
                      className="w-full min-h-[38px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white py-2 text-[11px] font-bold cursor-pointer"
                    >
                      Zamów do domu ({formatPLN(item.price + shipping)})
                    </button>
                    {isUnderage && (
                      <button
                        type="button"
                        onClick={() => handleAskParentsOnline('ElectroNet.pl', 'electronics', item.id)}
                        className="w-full min-h-[40px] rounded-lg border border-amber-500/55 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        👨‍👩‍👧 Zapytaj rodziców o zakup ({formatPLN(item.price)})
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. DOMOWASILA.PL — ONLINE HOME GYM STORE
  // =========================================================================
  if (siteKey === '__domowasila__') {
    return (
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
        <div className="rounded-xl border border-emerald-500/30 bg-white dark:bg-slate-900 p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-emerald-500 shrink-0" />
              <div>
                <h3 className="font-display text-sm font-bold">DomowaSila.pl</h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Wyposażenie domowej siłowni · Dostawa pod drzwi
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatPLN(save.balance)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Zbuduj własną strefę treningową w mieszkaniu. Po odbiorze paczki w domu trenujesz całkowicie za darmo o każdej porze!
          </p>
        </div>

        <OrderDeliveryBanner save={save} />

        {feedback && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="space-y-2">
          {HOME_GYM_CATALOG.map((item) => {
            const owned = homeGym.ownedIds.includes(item.id);
            const inOrder = orderedIds.has(item.id);
            const shipping = item.price >= 250 ? 0 : 14.99;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {item.icon} {item.brand} {item.name}
                    </p>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                      {item.specsSummary}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-bold tabular-nums">{formatPLN(item.price)}</p>
                    <p className="text-[9px] text-slate-400">
                      {shipping === 0 ? 'Dostawa 0 zł' : `+ ${formatPLN(shipping)} kurier`}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {item.description}
                </p>
                {owned ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    <Check className="w-3.5 h-3.5" /> Zainstalowane w Twoim domu
                  </span>
                ) : inOrder ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    <Truck className="w-3.5 h-3.5" /> W drodze do domu
                  </span>
                ) : (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleOrderSingle('DomowaSila.pl', 'home_gym', item.id)}
                      className="w-full min-h-[38px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white py-2 text-[11px] font-bold cursor-pointer"
                    >
                      Zamów do domu ({formatPLN(item.price + shipping)})
                    </button>
                    {isUnderage && (
                      <button
                        type="button"
                        onClick={() => handleAskParentsOnline('DomowaSila.pl', 'home_gym', item.id)}
                        className="w-full min-h-[40px] rounded-lg border border-amber-500/55 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        👨‍👩‍👧 Zapytaj rodziców o zakup ({formatPLN(item.price)})
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3 & 4. MODAMIX.PL (NEW FASHION) & LUMPEXONLINE.PL (SECOND-HAND)
  // =========================================================================
  if (siteKey === '__modamix__' || siteKey === '__lumpexonline__') {
    const isThrift = siteKey === '__lumpexonline__';
    const rawPool: ModularClothingItem[] =
      clothingSlot === 'top'
        ? MODULAR_TOPS
        : clothingSlot === 'bottom'
          ? MODULAR_BOTTOMS
          : MODULAR_SHOES;

    const filtered = rawPool
      .filter((item) => item.price > 0)
      .filter((item) => (isThrift ? item.tier === 'used' : item.tier !== 'used'))
      .filter((item) => (!isThrift && tierFilter !== 'all' ? item.tier === tierFilter : true))
      .filter((item) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.price - b.price);

    return (
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
        <div
          className={`rounded-xl border bg-white dark:bg-slate-900 p-3 space-y-2 ${
            isThrift ? 'border-emerald-500/35' : 'border-amber-500/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isThrift ? (
                <ShoppingBag className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <Shirt className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold truncate">
                  {isThrift ? 'LumpexOnline.pl — Second-Hand' : 'ModaMix.pl — Sklep Odzieżowy'}
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {isThrift
                    ? 'Tanie używane bluzy, spodnie i buty od 19 zł'
                    : 'Nowe kolekcje: od sieciówki po luksusowe domy mody'}
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums shrink-0">
              {formatPLN(save.balance)}
            </span>
          </div>

          {/* Slot switcher */}
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'top', label: '👕 Bluzy' },
                { id: 'bottom', label: '👖 Spodnie' },
                { id: 'shoes', label: '👟 Buty' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setClothingSlot(tab.id)}
                className={`rounded-lg py-1.5 text-[11px] font-bold cursor-pointer ${
                  clothingSlot === tab.id
                    ? isThrift
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!isThrift && (
            <div className="flex gap-1 overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'all', label: 'Wszystkie' },
                  { id: 'budget', label: 'Budżetowe' },
                  { id: 'branded', label: 'Markowe' },
                  { id: 'premium', label: 'Premium' },
                  { id: 'luxury', label: 'Luksus' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTierFilter(t.id)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                    tierFilter === t.id
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Szukaj marki lub modelu..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-[11px]"
            />
          </div>
        </div>

        <OrderDeliveryBanner save={save} />

        {feedback && (
          <div
            className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="space-y-2">
          {filtered.map((item) => {
            const owned = isModularClothingOwned(save, item.id);
            const inOrder = orderedIds.has(item.id);
            const shipping = item.price >= 250 ? 0 : 14.99;
            const tierMeta = MODULAR_CLOTHING_TIER_META[item.tier];
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 shrink-0 flex items-center justify-center text-base"
                      style={{ backgroundColor: item.primaryHex }}
                    >
                      <span>{item.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-snug">
                        {item.brand} · {item.name}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className={`font-semibold ${tierMeta.accentClass}`}>
                          {tierMeta.label}
                        </span>
                        {item.prestigeBonus > 0 ? ` · +${item.prestigeBonus} prestiżu` : ''}
                        {item.jobInterviewBonus > 0 ? ` · +${item.jobInterviewBonus}% etat` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-bold tabular-nums">{formatPLN(item.price)}</p>
                    <p className="text-[9px] text-slate-400">
                      {shipping === 0 ? '0 zł dost.' : `+ ${shipping} zł`}
                    </p>
                  </div>
                </div>

                {owned ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    <Check className="w-3.5 h-3.5" /> Już w Twojej szafie
                  </span>
                ) : inOrder ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    <Truck className="w-3.5 h-3.5" /> Paczka zamówiona (odbiór w domu)
                  </span>
                ) : (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleOrderSingle(
                          isThrift ? 'LumpexOnline.pl' : 'ModaMix.pl',
                          'clothing',
                          item.id
                        )
                      }
                      className={`w-full min-h-[38px] rounded-lg py-1.5 text-[11px] font-bold text-white cursor-pointer ${
                        isThrift
                          ? 'bg-emerald-600 hover:bg-emerald-500'
                          : 'bg-amber-600 hover:bg-amber-500'
                      }`}
                    >
                      Zamów do domu ({formatPLN(item.price + shipping)})
                    </button>
                    {isUnderage && (
                      <button
                        type="button"
                        onClick={() =>
                          handleAskParentsOnline(
                            isThrift ? 'LumpexOnline.pl' : 'ModaMix.pl',
                            'clothing',
                            item.id
                          )
                        }
                        className="w-full min-h-[40px] rounded-lg border border-amber-500/55 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        👨‍👩‍👧 Zapytaj rodziców o zakup ({formatPLN(item.price)})
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. KURIERMIEJSKI.PL — CITY NEWS & EVENTS PORTAL
  // =========================================================================
  if (siteKey === '__kuriermiejski__') {
    const weekday = formatWeekdayPL(save.currentDate);
    const hasWanted = Boolean(save.legal?.activeInvestigation);
    return (
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
        <div className="rounded-xl border border-rose-500/30 bg-white dark:bg-slate-900 p-3 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-rose-500" />
              <h3 className="font-display text-sm font-bold">KurierMiejski.pl</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500">
              {weekday}, {save.currentDate}
            </span>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Najświeższe informacje z Centrum, Nowego Miasta Bursztynowego i regionu
          </p>
        </div>

        {/* Lead story */}
        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            PILNE · NOWE MIASTO BURSZTYNOWE
          </span>
          <h4 className="font-display text-sm font-bold leading-snug">
            Wielka rozbudowa Galerii Amber Mall — nowe strefy elektroniki, mody i fitnessu!
          </h4>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Mieszkańcy regionu mogą już odwiedzać odświeżoną Galerię Amber Mall. Oprócz dziesiątek modeli bluz, spodni i obuwia otwarto salon z powerbankami, laptopami i stacjami PC oraz pełny dział wyposażenia domowych siłowni.
          </p>
          <div className="flex gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('__electronet__')}
              className="rounded-lg bg-sky-600/15 text-sky-700 dark:text-sky-300 px-2.5 py-1 text-[10px] font-bold cursor-pointer"
            >
              Sprawdź ElectroNet.pl →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('__modamix__')}
              className="rounded-lg bg-amber-600/15 text-amber-700 dark:text-amber-300 px-2.5 py-1 text-[10px] font-bold cursor-pointer"
            >
              Kolekcja ModaMix.pl →
            </button>
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            DROGI I POLICJA
          </span>
          <h4 className="text-xs font-bold">
            Wzmożone kontrole prędkości na trasach S8, A1 oraz wlotach do Bursztynowego
          </h4>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Wydział Ruchu Drogowego zapowiada patrole nieoznakowane i 20 aktywnych fotoradarów. Warto sprawdzić mapę GPS przed wciśnięciem gazu.
            {hasWanted
              ? ' Komenda potwierdza również prowadzenie bieżącego dochodzenia w dzielnicy — funkcjonariusze zwracają uwagę na rysopis i ubiór.'
              : ''}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            RYNEK PRACY I KURIEZY
          </span>
          <h4 className="text-xs font-bold">
            Boom na zakupy internetowe i dostawy paczek InPost
          </h4>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Coraz więcej mieszkańców zamawia sprzęt i odzież online z odbiorem w domu. Sortownia InPost przy S8 poszukuje kurierów — a dla osób z własnym laptopem lub PC rośnie rynek zleceń zdalnych.
          </p>
        </article>
      </div>
    );
  }

  // =========================================================================
  // 6. FITFORMA.PL — FITNESS, HEALTH & HOME TRAINING GUIDE
  // =========================================================================
  if (siteKey === '__fitforma__') {
    const ownedCount = homeGym.ownedIds.length;
    const totalGym = HOME_GYM_CATALOG.length;
    return (
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
        <div className="rounded-xl border border-emerald-500/30 bg-white dark:bg-slate-900 p-3 space-y-1.5">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-500" />
            <h3 className="font-display text-sm font-bold">FitForma.pl — Trening i Zdrowie</h3>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Twoje parametry: Forma <strong className="font-mono">{Math.round(save.fitnessLevel ?? 35)}%</strong> · Energia{' '}
            <strong className="font-mono">{Math.round(save.energy ?? 80)}%</strong> · Stres{' '}
            <strong className="font-mono">{Math.round(save.stress ?? 20)}%</strong>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold">Twój plan domowej siłowni</h4>
            <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              {ownedCount}/{totalGym} sprzętów
            </span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {ownedCount === 0
              ? 'Nie masz jeszcze domowego sprzętu. Zacznij od Maty i gum (79 zł) lub Drążka do futryny (99 zł), by odblokować darmowe treningi w mieszkaniu.'
              : ownedCount < 4
                ? 'Świetny początek! Masz już bazę do darmowego treningu w domu. Rozważ hantle regulowane lub ławkę ze sztangą, aby przyspieszyć regenerację nastroju i kondycji.'
                : 'Masz profesjonalną domową strefę treningową! Regularne sesje w domu utrzymują stres na minimum i wzmacniają zdrowie za 0 zł.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('__domowasila__')}
            className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white py-2 text-[11px] font-bold cursor-pointer"
          >
            Przejdź do sklepu DomowaSila.pl →
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <h4 className="text-xs font-bold">3 złote zasady formy w mieście</h4>
          <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <li>• <strong>Sen + regeneracja:</strong> Nie ćwicz z energią poniżej 20% — najpierw odpocznij w łóżku lub zjedz posiłek z lodówki.</li>
            <li>• <strong>Walka ze stresem:</strong> Trening na drążku lub bieżni w domu zbija stres szybciej i zdrowiej niż używki.</li>
            <li>• <strong>Mini sauna IR:</strong> Po ciężkim tygodniu pracy zbija nawet -24% stresu w jednej sesji domowej.</li>
          </ul>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. FINANSEPLUS.PL — FINANCIAL CALCULATORS & BUDGET TIPS
  // =========================================================================
  if (siteKey === '__finanseplus__') {
    const P = Math.max(0, Number(loanAmount) || 0);
    const n = Math.max(1, Math.min(360, Number(loanMonths) || 12));
    const annualRate = Math.max(0, Number(loanApr) || 0) / 100;
    const r = annualRate / 12;
    const monthlyPayment =
      r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPaid = monthlyPayment * n;
    const totalInterest = Math.max(0, totalPaid - P);

    const gTarget = Math.max(0, Number(goalAmount) || 0);
    const gMonthly = Math.max(1, Number(monthlySave) || 1);
    const totalLiquid = save.balance + (save.cashBalance || 0);
    const remainingToGoal = Math.max(0, gTarget - totalLiquid);
    const monthsToGoal = Math.ceil(remainingToGoal / gMonthly);

    return (
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
        <div className="rounded-xl border border-indigo-500/30 bg-white dark:bg-slate-900 p-3 space-y-1">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-indigo-500" />
            <h3 className="font-display text-sm font-bold">FinansePlus.pl — Kalkulatory</h3>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Twoje płynne środki: <strong className="font-mono tabular-nums">{formatPLN(totalLiquid)}</strong> (mBank + gotówka)
          </p>
        </div>

        {/* Loan Calculator */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
          <h4 className="text-xs font-bold">Kalkulator raty kredytu / leasingu auta</h4>
          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-500">Kwota (zł)</span>
              <input
                type="number"
                value={loanAmount}
                onChange={(e) => setLoanAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-500">Miesiące</span>
              <input
                type="number"
                value={loanMonths}
                onChange={(e) => setLoanMonths(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-500">RRSO (%)</span>
              <input
                type="number"
                step="0.5"
                value={loanApr}
                onChange={(e) => setLoanApr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono"
              />
            </label>
          </div>
          <div className="rounded-lg bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/70 dark:border-indigo-800/50 p-2.5 grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Rata miesięczna</p>
              <p className="font-mono font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                {formatPLN(Math.round(monthlyPayment))}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Koszt odsetek</p>
              <p className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                {formatPLN(Math.round(totalInterest))}
              </p>
            </div>
          </div>
        </div>

        {/* Savings Goal Calculator */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2.5">
          <h4 className="text-xs font-bold">Kalkulator celu oszczędnościowego</h4>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-500">Cel zakupu (zł)</span>
              <input
                type="number"
                value={goalAmount}
                onChange={(e) => setGoalAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-500">Odkładasz / mies. (zł)</span>
              <input
                type="number"
                value={monthlySave}
                onChange={(e) => setMonthlySave(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono"
              />
            </label>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            {remainingToGoal === 0 ? (
              <strong className="text-emerald-600 dark:text-emerald-400">
                Masz już pełną kwotę na realizację tego celu!
              </strong>
            ) : (
              <>
                Brakuje <strong className="font-mono">{formatPLN(remainingToGoal)}</strong> — przy tym tempie osiągniesz cel za około{' '}
                <strong className="font-mono text-indigo-600 dark:text-indigo-400">{monthsToGoal} mies.</strong>
              </>
            )}
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 8. MIASTOFORUM.PL — INTERACTIVE COMMUNITY FORUM
  // =========================================================================
  if (siteKey === '__miastoforum__') {
    const likedIds = save.forumLikedIds || [];
    const userComments = save.forumComments || [];

    const handleToggleLike = (postId: string) => {
      if (!onUpdateSave) return;
      const exists = likedIds.includes(postId);
      const nextLiked = exists ? likedIds.filter((id) => id !== postId) : [...likedIds, postId];
      onUpdateSave({ ...save, forumLikedIds: nextLiked });
    };

    const handleAddPost = (e: React.FormEvent) => {
      e.preventDefault();
      if (!onUpdateSave) return;
      const cleanBody = forumDraftBody.trim();
      const cleanTitle = forumDraftTitle.trim();
      if (!cleanBody) return;
      const newPost: BrowserForumComment = {
        id: `user_post_${Date.now()}`,
        threadId: forumTopic,
        author: save.playerName || 'Gracz',
        text: cleanTitle ? `${cleanTitle} — ${cleanBody}` : cleanBody,
        date: save.currentDate,
      };
      onUpdateSave({
        ...save,
        forumComments: [newPost, ...userComments].slice(0, 40),
      });
      setForumDraftTitle('');
      setForumDraftBody('');
      setFeedback({ type: 'ok', text: 'Dodano Twój wpis na MiastoForum.pl!' });
    };

    return (
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
        <div className="rounded-xl border border-violet-500/30 bg-white dark:bg-slate-900 p-3 space-y-1">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-violet-500" />
            <h3 className="font-display text-sm font-bold">MiastoForum.pl — Społeczność</h3>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Dyskusje mieszkańców, porady o pracy, autach, Amber Mall i stylu
          </p>
        </div>

        {/* New post form */}
        <form
          onSubmit={handleAddPost}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold">Dodaj nowy wpis</span>
            <select
              value={forumTopic}
              onChange={(e) => setForumTopic(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-0.5 text-[10px]"
            >
              <option value="Porady">Porady</option>
              <option value="Miasto">Miasto</option>
              <option value="Moda">Moda</option>
              <option value="Motoryzacja">Motoryzacja</option>
            </select>
          </div>
          <input
            type="text"
            value={forumDraftTitle}
            onChange={(e) => setForumDraftTitle(e.target.value)}
            placeholder="Temat wpisu (opcjonalnie)..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px]"
          />
          <textarea
            rows={2}
            value={forumDraftBody}
            onChange={(e) => setForumDraftBody(e.target.value)}
            placeholder="Podziel się opinią lub pytaniem z mieszkańcami..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-[11px] resize-none"
          />
          <button
            type="submit"
            disabled={!forumDraftBody.trim()}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-white py-1.5 text-[11px] font-bold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Opublikuj na forum
          </button>
        </form>

        {feedback && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
            {feedback.text}
          </div>
        )}

        {/* Player's own comments */}
        {userComments.map((c) => {
          const liked = likedIds.includes(c.id);
          return (
            <div
              key={c.id}
              className="rounded-xl border border-violet-300/60 dark:border-violet-800/60 bg-violet-50/40 dark:bg-violet-950/20 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <strong className="text-violet-700 dark:text-violet-300">
                  {c.author} · {c.threadId}
                </strong>
                <span>{c.date}</span>
              </div>
              <p className="text-[11px] text-slate-800 dark:text-slate-200 leading-relaxed">
                {c.text}
              </p>
              <button
                type="button"
                onClick={() => handleToggleLike(c.id)}
                className={`inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer ${
                  liked ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'
                }`}
              >
                <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
                {1 + (liked ? 1 : 0)}
              </button>
            </div>
          );
        })}

        {/* Curated community posts */}
        {STATIC_FORUM_POSTS.map((post) => {
          const liked = likedIds.includes(post.id);
          return (
            <div
              key={post.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                <span>
                  <strong className="text-slate-800 dark:text-slate-200">{post.author}</strong> · {post.badge} ·{' '}
                  <span className="text-violet-600 dark:text-violet-400 font-semibold">{post.topic}</span>
                </span>
                <span className="shrink-0">{post.timeAgo}</span>
              </div>
              <h4 className="text-xs font-bold leading-snug">{post.title}</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {post.body}
              </p>
              <button
                type="button"
                onClick={() => handleToggleLike(post.id)}
                className={`inline-flex items-center gap-1 pt-0.5 text-[11px] font-bold cursor-pointer ${
                  liked ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <ThumbsUp className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                Przydatne ({post.baseLikes + (liked ? 1 : 0)})
              </button>
            </div>
          );
        })}
      </div>
    );
  }

  // =========================================================================
  // 9. TESTLAB.PL — PRODUCT REVIEWS & RANKINGS
  // =========================================================================
  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3 space-y-3 text-slate-900 dark:text-slate-100">
      <div className="rounded-xl border border-amber-500/30 bg-white dark:bg-slate-900 p-3 space-y-1">
        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          <h3 className="font-display text-sm font-bold">TestLab.pl — Testy i Recenzje</h3>
        </div>
        <p className="text-[10px] text-slate-500 dark:text-slate-400">
          Niezależne oceny elektroniki, domowych siłowni i odzieży z Amber Mall
        </p>
      </div>

      <div className="space-y-2.5">
        {TESTLAB_REVIEWS.map((rev) => (
          <div
            key={rev.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  {rev.category} · {rev.priceLabel}
                </span>
                <h4 className="text-xs font-bold leading-snug">{rev.title}</h4>
              </div>
              <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-0.5 font-mono text-[11px] font-bold shrink-0">
                <Star className="w-3 h-3 fill-current" />
                {rev.rating.toFixed(1)}
              </span>
            </div>
            <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
              {rev.verdict}
            </p>
            <div className="text-[10px] space-y-0.5">
              <p className="text-emerald-700 dark:text-emerald-400">
                <strong>+ Plusy:</strong> {rev.pros}
              </p>
              <p className="text-rose-600 dark:text-rose-400">
                <strong>− Minusy:</strong> {rev.cons}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(rev.targetSite)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 py-1.5 text-[11px] font-bold cursor-pointer"
            >
              <span>Zobacz w sklepie online</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
