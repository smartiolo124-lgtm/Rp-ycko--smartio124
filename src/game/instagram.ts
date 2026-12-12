import { formatPLN } from './catalog';
import {
  FriendsRelationId,
  InstagramComment,
  InstagramDetailId,
  InstagramFaceVisibility,
  InstagramMotifId,
  InstagramState,
  InstagramTimeOfDay,
  SaveGame,
} from './types';

export interface InstagramMotifSpec {
  id: InstagramMotifId;
  emoji: string;
  label: string;
  shortLabel: string;
  description: string;
}

export interface InstagramDetailSpec {
  id: InstagramDetailId;
  group: 'vehicles' | 'wealth' | 'lifestyle';
  relatedMotifs: InstagramMotifId[];
  label: string;
  riskTag: string;
  osintWeight: number;
}

export const INSTAGRAM_MOTIFS: InstagramMotifSpec[] = [
  {
    id: 'fast_cars',
    emoji: '🏎️',
    label: 'Szybkie fury / Motoryzacja',
    shortLabel: 'Szybkie fury',
    description: 'Auto, kokpit, nocny spot, prędkość na liczniku lub topowy E-Bike.',
  },
  {
    id: 'cash',
    emoji: '💵',
    label: 'Pieniądze / Pliki gotówki / Przelewy',
    shortLabel: 'Gotówka',
    description: 'Banknoty 500/200 zł, wypchany portfel, torba z kasą lub saldo.',
  },
  {
    id: 'luxury',
    emoji: '⌚',
    label: 'Luksusowe rzeczy / Droga odzież / Biżuteria',
    shortLabel: 'Luksus',
    description: 'Markowe zakupy, drogie zegarki, łańcuch lub ekskluzywny styl.',
  },
  {
    id: 'gambling_trading',
    emoji: '🎰',
    label: 'Hazard / Wygrana w kasynie / Wykresy giełdowe',
    shortLabel: 'Kasyno / Giełda',
    description: 'Screen z Total Casino, zielony portfel akcji/ETF lub kupon.',
  },
  {
    id: 'nightlife',
    emoji: '🌃',
    label: 'Nocne życie / Impreza / Miasto po zmroku',
    shortLabel: 'Nocne życie',
    description: 'Klub, stolik VIP, neony miasta nocą lub późny wyjazd na miasto.',
  },
  {
    id: 'masked_dark',
    emoji: '🥷',
    label: 'Zamaskowany styl / Kominiarka / Mroczny klimat',
    shortLabel: 'Kominiarka / Mrok',
    description: 'Ciemny dres, kominiarka, zasłonięta twarz, podziemny klimat.',
  },
  {
    id: 'fitness_chill',
    emoji: '💪',
    label: 'Trening / Sylwetka / Codzienny chill',
    shortLabel: 'Trening / Chill',
    description: 'Siłownia, forma, poranna kawa, normalny dzień bez przypału.',
  },
];

export const INSTAGRAM_DETAIL_SPECS: InstagramDetailSpec[] = [
  // Motoryzacja
  {
    id: 'luxury_interior',
    group: 'vehicles',
    relatedMotifs: ['fast_cars', 'luxury'],
    label: 'Luksusowe wnętrze / kierownica (BMW, Mercedes, Audi, Porsche)',
    riskTag: 'Wnętrze auta',
    osintWeight: 8,
  },
  {
    id: 'speed_200',
    group: 'vehicles',
    relatedMotifs: ['fast_cars', 'nightlife'],
    label: 'Licznik pokazujący 200+ km/h',
    riskTag: '200+ km/h',
    osintWeight: 22,
  },
  {
    id: 'visible_plates',
    group: 'vehicles',
    relatedMotifs: ['fast_cars', 'nightlife', 'masked_dark'],
    label: 'Widoczne tablice rejestracyjne auta',
    riskTag: 'Widoczne blachy',
    osintWeight: 26,
  },
  {
    id: 'night_drift_spot',
    group: 'vehicles',
    relatedMotifs: ['fast_cars', 'nightlife'],
    label: 'Nocny spot / drift / stacja benzynowa nocą',
    riskTag: 'Nocny spot',
    osintWeight: 10,
  },
  {
    id: 'luxury_ebike',
    group: 'vehicles',
    relatedMotifs: ['fast_cars', 'fitness_chill'],
    label: 'Luksusowy rower / E-Bike',
    riskTag: 'E-Bike',
    osintWeight: 4,
  },

  // Pieniądze i luksus
  {
    id: 'cash_wads',
    group: 'wealth',
    relatedMotifs: ['cash', 'masked_dark', 'nightlife'],
    label: 'Grube pliki banknotów (500 zł / 200 zł)',
    riskTag: 'Pliki gotówki',
    osintWeight: 20,
  },
  {
    id: 'cash_bag',
    group: 'wealth',
    relatedMotifs: ['cash', 'masked_dark'],
    label: 'Wypchany portfel / torba z gotówką',
    riskTag: 'Torba z kasą',
    osintWeight: 24,
  },
  {
    id: 'balance_screen',
    group: 'wealth',
    relatedMotifs: ['cash', 'gambling_trading'],
    label: 'Screen z konta / dużej wygranej w kasynie lub na giełdzie',
    riskTag: 'Screen wygranej',
    osintWeight: 9,
  },
  {
    id: 'designer_shopping',
    group: 'wealth',
    relatedMotifs: ['luxury', 'cash', 'nightlife'],
    label: 'Drogie zakupy w markowych sklepach / zegarek / biżuteria',
    riskTag: 'Luksusowy flex',
    osintWeight: 11,
  },

  // Klimat / Styl
  {
    id: 'club_party',
    group: 'lifestyle',
    relatedMotifs: ['nightlife', 'luxury', 'cash'],
    label: 'Klub / stolik VIP / nocna impreza',
    riskTag: 'Impreza VIP',
    osintWeight: 6,
  },
  {
    id: 'masked_balaclava',
    group: 'lifestyle',
    relatedMotifs: ['masked_dark', 'nightlife', 'fast_cars', 'cash'],
    label: 'Kominiarka / zasłonięta twarz w kadrze',
    riskTag: 'Kominiarka',
    osintWeight: 16,
  },
  {
    id: 'gym_physique',
    group: 'lifestyle',
    relatedMotifs: ['fitness_chill'],
    label: 'Siłownia / trening / codzienny chill',
    riskTag: 'Trening',
    osintWeight: 0,
  },
];

export const INSTAGRAM_LOCATION_TAGS = [
  'Centrum',
  'Żabka',
  'Dziupla / Obrzeża',
  'Trasa szybkiego ruchu',
  'Garaż / Salon',
  'Dom / Mieszkanie',
];

export const INSTAGRAM_HASHTAG_PRESETS = [
  '#cash',
  '#nightdrive',
  '#fastlife',
  '#nolimits',
  '#yolo',
  '#flex',
  '#midnight',
  '#warszawa',
  '#totalcasino',
  '#hoodlife',
  '#fitness',
];

export interface BuiltInSnapshotTemplate {
  id: string;
  title: string;
  subtitle: string;
  defaultMotifs: InstagramMotifId[];
  defaultDetails: InstagramDetailId[];
  defaultLocation: string;
}

export function getBuiltInSnapshotTemplates(save: SaveGame): BuiltInSnapshotTemplate[] {
  const usableCar = (save.ownedCars || []).find((c) => !c.confiscatedByPolice);
  return [
    {
      id: 'snap_garage',
      title: usableCar
        ? `Garaż: ${usableCar.config.brand} ${usableCar.config.modelName}`
        : 'Nocna fura pod neonem',
      subtitle: usableCar
        ? `Lakier ${usableCar.config.paintName || 'Custom'} · ${usableCar.config.hp} KM`
        : 'Motoryzacyjny kadr z kokpitu',
      defaultMotifs: ['fast_cars', 'nightlife'],
      defaultDetails: ['luxury_interior', 'night_drift_spot'],
      defaultLocation: 'Garaż / Salon',
    },
    {
      id: 'snap_casino',
      title: 'Total Casino — Gorący strzał',
      subtitle: `Wygrane łącznie: ${formatPLN(save.casinoWon || 0)}`,
      defaultMotifs: ['gambling_trading', 'cash'],
      defaultDetails: ['balance_screen'],
      defaultLocation: 'Dom / Mieszkanie',
    },
    {
      id: 'snap_trading',
      title: 'Trading — Zielone wykresy',
      subtitle: `Realized P&L: ${formatPLN(save.realizedPnL || 0)}`,
      defaultMotifs: ['gambling_trading', 'luxury'],
      defaultDetails: ['balance_screen'],
      defaultLocation: 'Centrum',
    },
    {
      id: 'snap_night',
      title: 'Nocny patrol po mieście',
      subtitle: 'Ciemne ulice po 22:00',
      defaultMotifs: ['nightlife', 'masked_dark'],
      defaultDetails: ['night_drift_spot'],
      defaultLocation: 'Centrum',
    },
  ];
}

export function generateBuiltInSnapshotDataUrl(templateId: string, save: SaveGame): string {
  const usableCar = (save.ownedCars || []).find((c) => !c.confiscatedByPolice);
  const paintHex = usableCar?.config.paintHex || '#2563eb';
  const carName = usableCar
    ? `${usableCar.config.brand} ${usableCar.config.modelName}`
    : 'M-Sport Coupe 340i';

  let svg = '';
  if (templateId === 'snap_casino') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e1b4b"/>
          <stop offset="100%" stop-color="#090d1f"/>
        </linearGradient>
      </defs>
      <rect width="480" height="320" fill="url(#g)"/>
      <circle cx="380" cy="70" r="95" fill="#facc15" opacity="0.14"/>
      <rect x="40" y="42" width="400" height="236" rx="20" fill="#111827" stroke="#eab308" stroke-width="2.5"/>
      <text x="240" y="96" text-anchor="middle" fill="#fde047" font-family="sans-serif" font-size="18" font-weight="800">TOTAL CASINO · VIP SESSION</text>
      <rect x="74" y="122" width="100" height="82" rx="12" fill="#1e293b" stroke="#facc15"/>
      <rect x="190" y="122" width="100" height="82" rx="12" fill="#1e293b" stroke="#facc15"/>
      <rect x="306" y="122" width="100" height="82" rx="12" fill="#1e293b" stroke="#facc15"/>
      <text x="124" y="176" text-anchor="middle" fill="#fbbf24" font-family="sans-serif" font-size="38" font-weight="900">7</text>
      <text x="240" y="176" text-anchor="middle" fill="#fbbf24" font-family="sans-serif" font-size="38" font-weight="900">7</text>
      <text x="356" y="176" text-anchor="middle" fill="#fbbf24" font-family="sans-serif" font-size="38" font-weight="900">7</text>
      <text x="240" y="246" text-anchor="middle" fill="#34d399" font-family="monospace" font-size="22" font-weight="800">${escapeXml(formatPLN(Math.max(2500, save.casinoWon || 12500)))}</text>
    </svg>`;
  } else if (templateId === 'snap_trading') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320">
      <rect width="480" height="320" fill="#06121b"/>
      <path d="M32 250 L96 226 L154 238 L218 168 L280 182 L346 98 L446 58" fill="none" stroke="#10b981" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M32 250 L96 226 L154 238 L218 168 L280 182 L346 98 L446 58 L446 300 L32 300 Z" fill="#10b981" opacity="0.16"/>
      <circle cx="446" cy="58" r="8" fill="#34d399"/>
      <text x="36" y="54" fill="#a7f3d0" font-family="monospace" font-size="16" font-weight="700">MY PORTFOLIO · GREEN SESSION</text>
      <text x="36" y="88" fill="#ffffff" font-family="monospace" font-size="28" font-weight="800">+28.4% TODAY</text>
      <text x="36" y="118" fill="#6ee7b7" font-family="monospace" font-size="14">NVAI / S&amp;P 500 / WIG20</text>
    </svg>`;
  } else if (templateId === 'snap_night') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320">
      <defs>
        <linearGradient id="ng" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#090d1f"/>
          <stop offset="100%" stop-color="#1e1b4b"/>
        </linearGradient>
      </defs>
      <rect width="480" height="320" fill="url(#ng)"/>
      <rect x="44" y="110" width="54" height="160" fill="#0f172a"/>
      <rect x="114" y="76" width="68" height="194" fill="#111827"/>
      <rect x="200" y="96" width="84" height="174" fill="#0f172a"/>
      <rect x="304" y="64" width="62" height="206" fill="#111827"/>
      <rect x="382" y="122" width="58" height="148" fill="#0f172a"/>
      <rect y="264" width="480" height="56" fill="#020617"/>
      <line x1="20" y1="292" x2="460" y2="292" stroke="#f59e0b" stroke-width="3" stroke-dasharray="18 14"/>
      <circle cx="96" cy="56" r="24" fill="#e2e8f0" opacity="0.88"/>
      <text x="240" y="246" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="16" font-weight="700">CITY NIGHTS · AFTER 22:00</text>
    </svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
      </defs>
      <rect width="480" height="320" fill="url(#bg)"/>
      <ellipse cx="240" cy="242" rx="168" ry="22" fill="#020617" opacity="0.85"/>
      <path d="M88 214 L118 164 L182 140 L306 140 L368 172 L404 190 L404 224 L76 224 Z" fill="${escapeXml(paintHex)}"/>
      <path d="M132 164 L186 146 L296 146 L342 172 Z" fill="#0f172a" opacity="0.85"/>
      <circle cx="144" cy="226" r="30" fill="#09090b" stroke="#94a3b8" stroke-width="5"/>
      <circle cx="342" cy="226" r="30" fill="#09090b" stroke="#94a3b8" stroke-width="5"/>
      <text x="28" y="46" fill="#f8fafc" font-family="sans-serif" font-size="18" font-weight="800">${escapeXml(carName)}</text>
      <text x="28" y="70" fill="#94a3b8" font-family="monospace" font-size="13">GARAGE EDITION · STREET SPEC</text>
    </svg>`;
  }
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function compressExternalImageFile(
  file: File,
  maxDim = 480,
  quality = 0.7
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Nie udało się odczytać pliku obrazu.'));
      }
    };
    reader.onerror = () => reject(new Error('Błąd odczytu wybranego pliku obrazu.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Wybrany plik nie jest poprawnym obrazem.'));
    el.src = dataUrl;
  });

  const srcW = Math.max(1, img.naturalWidth || img.width || maxDim);
  const srcH = Math.max(1, img.naturalHeight || img.height || maxDim);
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const outW = Math.max(1, Math.round(srcW * scale));
  const outH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Brak obsługi Canvas w przeglądarce.');
  }
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, 0, 0, outW, outH);

  let compressed = canvas.toDataURL('image/jpeg', quality);
  if (compressed.length > 220_000) {
    compressed = canvas.toDataURL('image/jpeg', 0.52);
  }
  return compressed;
}

export function createDefaultInstagramHandle(playerName: string): string {
  const clean = (playerName || 'gracz')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return `@${clean || 'mylifelab'}_pl`;
}

export function createInitialInstagramState(
  playerName = 'Gracz',
  initialFollowers = 142
): InstagramState {
  return {
    handle: createDefaultInstagramHandle(playerName),
    bio: 'Warszawa · Motoryzacja, finanse i nocne przejazdy.',
    avatarMode: 'character',
    customAvatarDataUrl: null,
    followersCount: Math.max(0, Math.round(initialFollowers)),
    policeSurveillanceLevel: 0,
    osintNotes: [],
    posts: [],
  };
}

export interface InstagramPostAnalysisInput {
  motifs: InstagramMotifId[];
  details: InstagramDetailId[];
  faceVisibility: InstagramFaceVisibility;
  timeOfDay: InstagramTimeOfDay;
  locationTag: string;
  ageYears: number;
  hasLegalJob: boolean;
  followersCount: number;
  friendsRelation?: FriendsRelationId;
}

export interface InstagramPostAnalysisResult {
  likesCount: number;
  followersGain: number;
  comments: InstagramComment[];
  osintRiskDelta: number;
  osintFlagSummary: string;
}

const HYPE_HANDLES = [
  ['@kacper_wawa', 'Kacper · Mokotów'],
  ['@maja.vibe', 'Maja S.'],
  ['@dawid_e46', 'Dawid M-Power'],
  ['@bartek_gielda', 'Bartek Giełda'],
  ['@oliwia_lux', 'Oliwia K.'],
  ['@szymon_nocny', 'Szymon Night'],
  ['@anon_patrol', 'Konto prywatne'],
  ['@hubert_24h', 'Hubert W.'],
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function analyzeInstagramPostImpact(
  input: InstagramPostAnalysisInput
): InstagramPostAnalysisResult {
  const motifs = new Set(input.motifs);
  const details = new Set(input.details);

  // 1. Reach & Likes calculation
  let likesBase = 24 + Math.round(input.followersCount * 0.12);
  let followersGain = 4 + Math.floor(Math.random() * 7);

  if (motifs.has('fast_cars')) {
    likesBase += 48 + Math.floor(Math.random() * 40);
    followersGain += 14;
  }
  if (motifs.has('cash')) {
    likesBase += 56 + Math.floor(Math.random() * 48);
    followersGain += 18;
  }
  if (motifs.has('luxury')) {
    likesBase += 36 + Math.floor(Math.random() * 30);
    followersGain += 11;
  }
  if (motifs.has('gambling_trading')) {
    likesBase += 28 + Math.floor(Math.random() * 24);
    followersGain += 8;
  }
  if (motifs.has('nightlife')) {
    likesBase += 30 + Math.floor(Math.random() * 26);
    followersGain += 9;
  }
  if (motifs.has('masked_dark')) {
    likesBase += 34 + Math.floor(Math.random() * 25);
    followersGain += 10;
  }
  if (motifs.has('fitness_chill')) {
    likesBase += 20 + Math.floor(Math.random() * 18);
    followersGain += 6;
  }

  if (details.has('speed_200')) {
    likesBase += 45;
    followersGain += 12;
  }
  if (details.has('cash_wads') || details.has('cash_bag')) {
    likesBase += 52;
    followersGain += 16;
  }
  if (details.has('luxury_interior')) {
    likesBase += 28;
    followersGain += 9;
  }

  const friendReachMult =
    input.friendsRelation === 'pelni_podziwu'
      ? 1.25
      : input.friendsRelation === 'wspierajacy'
        ? 1.12
        : input.friendsRelation === 'brak'
          ? 0.72
          : 1.0;

  if (input.friendsRelation === 'pelni_podziwu') {
    followersGain = Math.round(followersGain * 1.28);
  } else if (input.friendsRelation === 'brak') {
    followersGain = Math.max(1, Math.round(followersGain * 0.75));
  }

  const likesCount = Math.max(8, Math.round(likesBase * friendReachMult * (0.9 + Math.random() * 0.28)));

  // 2. Police OSINT surveillance calculation
  let osintDelta = 0;
  const reasons: string[] = [];

  for (const spec of INSTAGRAM_DETAIL_SPECS) {
    if (details.has(spec.id) && spec.osintWeight > 0) {
      osintDelta += spec.osintWeight;
    }
  }
  if (motifs.has('cash') && !details.has('cash_wads') && !details.has('cash_bag')) {
    osintDelta += 9;
  }
  if (motifs.has('masked_dark') && !details.has('masked_balaclava')) {
    osintDelta += 10;
  }
  if (motifs.has('fast_cars') && input.locationTag === 'Trasa szybkiego ruchu') {
    osintDelta += 6;
  }
  if (input.locationTag === 'Dziupla / Obrzeża') {
    osintDelta += 11;
    reasons.push('oznaczona lokalizacja obrzeży/dziupli');
  }

  const isYoungUnexplainedWealth =
    (input.ageYears < 24 || !input.hasLegalJob) &&
    (motifs.has('cash') || details.has('cash_wads') || details.has('cash_bag')) &&
    (motifs.has('fast_cars') || motifs.has('luxury'));

  if (isYoungUnexplainedWealth) {
    osintDelta += 16;
    reasons.push(
      !input.hasLegalJob
        ? 'duża gotówka/luksus bez legalnego etatu'
        : `duża gotówka/auta w młodym wieku (${input.ageYears} l.)`
    );
  }

  if (input.faceVisibility === 'face_visible') {
    if (osintDelta > 0) {
      osintDelta = Math.round(osintDelta * 1.25);
      reasons.push('widoczna twarz (łatwa identyfikacja)');
    }
  } else {
    // Hidden face + night lowers immediate OSINT identification spike (unless plates are visible)
    const mult = input.timeOfDay === 'night' ? 0.55 : 0.72;
    osintDelta = details.has('visible_plates')
      ? Math.round(osintDelta * 0.9)
      : Math.round(osintDelta * mult);
  }

  if (details.has('visible_plates')) reasons.push('widoczne tablice rejestracyjne');
  if (details.has('speed_200')) reasons.push('licznik 200+ km/h');
  if (details.has('cash_wads') || details.has('cash_bag')) reasons.push('pliki gotówki w kadrze');
  if (details.has('masked_balaclava')) reasons.push('kominiarka w kadrze');

  osintDelta = Math.max(0, Math.min(55, osintDelta));

  // 3. Context-aware Polish NPC comments
  const comments: InstagramComment[] = [];
  const makeComment = (
    text: string,
    tone: InstagramComment['tone'],
    idx: number
  ): InstagramComment => {
    const [authorHandle, authorLabel] = HYPE_HANDLES[(idx + Math.floor(Math.random() * 3)) % HYPE_HANDLES.length];
    return {
      id: `igc_${Date.now()}_${idx}_${Math.floor(Math.random() * 999)}`,
      authorHandle,
      authorLabel,
      text,
      tone,
      likes: 2 + Math.floor(Math.random() * Math.max(6, Math.round(likesCount * 0.14))),
    };
  };

  if (motifs.has('fast_cars') || details.has('luxury_interior')) {
    comments.push(
      makeComment(
        pickRandom([
          'Ale fura wariacie 🔥 kiedy robimy nocny przejazd?',
          'Siedzi konkretnie ten kokpit, szacun 🏎️💨',
          'Czysty styl na drodze, zazdro w opór!',
        ]),
        'hype',
        0
      )
    );
  }

  if (details.has('visible_plates') || details.has('speed_200')) {
    comments.push(
      makeComment(
        details.has('visible_plates')
          ? 'Zamaż blachy bo psy patrzą 😂🚔 serio usuń to zanim ktoś podkabluje!'
          : '200+ po trasie i jeszcze wrzucasz na relację 😅 uważaj na drogówkę!',
        'police_warning',
        1
      )
    );
  }

  if (details.has('cash_wads') || details.has('cash_bag') || motifs.has('cash')) {
    comments.push(
      makeComment(
        !input.hasLegalJob || input.ageYears <= 22
          ? `Skąd tyle gotówki w wieku ${input.ageYears} lat?! 👀💸 Urząd Skarbowy już klika obserwuj...`
          : 'Grube pliki lecą widzę 💵🔥 naucz jak tak kręcić temat!',
        'suspicious',
        2
      )
    );
  }

  if (details.has('masked_balaclava') || motifs.has('masked_dark')) {
    comments.push(
      makeComment(
        input.faceVisibility === 'face_visible'
          ? 'Ziomek zakładasz kominiarkę a i tak widać pół twarzy w odbiciu 😅🥷'
          : 'Klimat jak z nocnej akcji po 23:00 🥷🌑',
        input.faceVisibility === 'face_visible' ? 'police_warning' : 'hype',
        3
      )
    );
  }

  if (motifs.has('gambling_trading')) {
    comments.push(
      makeComment(
        pickRandom([
          'Dobra passa w kasynie albo na giełdzie — wypłacaj póki zielono! 📈🎰',
          'Graty strzału, tylko nie oddaj tego z powrotem 😂',
        ]),
        'hype',
        4
      )
    );
  }

  if (motifs.has('fitness_chill') && comments.length < 2) {
    comments.push(
      makeComment(
        pickRandom([
          'Forma rośnie, dobra robota 💪',
          'Spokojny vibe i pełna konsekwencja, tak trzymać!',
        ]),
        'hype',
        5
      )
    );
  }

  if (input.friendsRelation === 'zazdrosni') {
    comments.unshift(
      makeComment(
        pickRandom([
          'Ciekawe ile z tego na kredyt albo od rodziców 🙄',
          'Znowu na pokaz... na żywo jakoś mniej imponuje 👀',
          'Łatwo tak pozować w internecie, zobaczymy za rok 😏',
        ]),
        'envy',
        1
      )
    );
  } else if (input.friendsRelation === 'pelni_podziwu') {
    comments.unshift(
      makeComment(
        pickRandom([
          'Zawsze wiedziałem że zajdziesz daleko, pełen podziw! 🔥👏',
          'Inspirujesz całą ekipę, poziom nieosiągalny dla innych 💯',
          'Klasa sama w sobie, szacun za to jak ogarniasz życie 🔥',
        ]),
        'hype',
        0
      )
    );
  }

  if (comments.length === 0) {
    comments.push(
      makeComment(
        input.friendsRelation === 'brak' ? 'Ciekawe ujęcie 👀' : 'Mocny kadr 🔥 lecisz dalej!',
        'hype',
        6
      ),
      makeComment('Dobrze to wygląda 👀', 'envy', 7)
    );
  }

  return {
    likesCount,
    followersGain,
    comments: comments.slice(0, 4),
    osintRiskDelta: osintDelta,
    osintFlagSummary:
      reasons.length > 0
        ? reasons.join(' · ')
        : osintDelta === 0
          ? 'Bezpieczny post lifestyle / brak flag OSINT'
          : 'Niewielkie zainteresowanie algorytmu',
  };
}
