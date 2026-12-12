import { EnterableBuildingSpec } from './liveWorld';
import { getPlayerRobberyWeapon, PlayerRobberyWeaponInfo } from './carjackingSystem';
import { pickJudgeForCase, updateCaseRegistryStatus } from './justiceSystem';
import {
  CourtCaseRecord,
  LegalState,
  LifeEventItem,
  SaveGame,
} from './types';

export type ShopClerkPersonality = 'terrified' | 'nervous' | 'stubborn' | 'calm';

export type ShopRobberyStage =
  | 'entering'
  | 'weapon_shown'
  | 'death_threatened'
  | 'emptying_register'
  | 'loot_collected'
  | 'alarm_fled';

export type ShopRobberyAction =
  | 'show_weapon'
  | 'threaten_kill'
  | 'threaten_verbal'
  | 'demand_all_cash'
  | 'flee';

export interface ShopClerkProfile {
  name: string;
  roleLabel: string;
  personality: ShopClerkPersonality;
  personalityLabel: string;
}

export interface ShopRobberySession {
  id: string;
  shopId: string;
  shopName: string;
  serviceKey: string;
  weapon: PlayerRobberyWeaponInfo;
  hasBalaclava: boolean;
  hasGloves: boolean;
  clerk: ShopClerkProfile;
  stage: ShopRobberyStage;
  fearLevel: number; // 0..100
  weaponShown: boolean;
  deathThreatened: boolean;
  silentAlarmTriggered: boolean;
  witnessesCount: number;
  registerCashTotal: number; // Rolled strictly in 400..15000 PLN
  cashTaken: number;
  clerkDialogue: string;
  statusNote: string;
  actionLog: Array<{ id: string; actor: 'player' | 'clerk' | 'system'; text: string }>;
  stressAccumulated: number;
  finished: boolean;
}

const ROBBABLE_SHOP_SERVICE_KEYS = new Set<string>([
  'zabka',
  'pharmacy',
  'gsm_shop',
  'clothing_shop',
  'bike_shop',
  'watch_shop',
  'luxury_clothing_shop',
  'restaurant_pizzeria',
  'restaurant_bistro',
  'cafe_bulwar',
  'village_inn',
  'restaurant_vip',
  'gas_station',
]);

const CLERK_NAMES = [
  'Kasia (kasjerka)',
  'Pani Halina',
  'Kacper (zmiana popołudniowa)',
  'Daria (sprzedawczyni)',
  'Pan Marek (właściciel)',
  'Wiktoria (kasa)',
  'Bartek (student na zmianie)',
  'Monika (kierowniczka zmiany)',
  'Tomasz (sprzedawca)',
  'Oliwia (kasa)',
];

const CLERK_PERSONALITY_LABELS: Record<ShopClerkPersonality, string> = {
  terrified: 'Łatwo wpada w panikę',
  nervous: 'Roztrzęsiony',
  stubborn: 'Opanowany / stawia opór',
  calm: 'Rozsądny (nie ryzykuje życia)',
};

function makeUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function randInt(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}

/**
 * Checks whether an enterable building is a Żabka or small shop that can be robbed.
 */
export function isRobbableShopBuilding(
  bld: Pick<EnterableBuildingSpec, 'id' | 'serviceKey'> | null | undefined
): boolean {
  if (!bld) return false;
  if (ROBBABLE_SHOP_SERVICE_KEYS.has(bld.serviceKey)) return true;
  if (bld.id.includes('zabka')) return true;
  return false;
}

/**
 * Rolls varied cash register contents strictly in 400 zł – 15 000 zł.
 * Different every robbery: sometimes after cash pickup (400–1 450 zł),
 * usually normal daily turnover (1 500–5 200 zł), sometimes full drawer (5 300–9 800 zł),
 * and occasionally a huge pre-armored-car haul up to 15 000 zł!
 */
export function rollShopCashRegisterPln(serviceKey: string, currentTimeMinutes: number): number {
  const isEveningPeak = currentTimeMinutes >= 1020 && currentTimeMinutes <= 1350; // 17:00 - 22:30
  const isHighValueShop =
    serviceKey === 'watch_shop' ||
    serviceKey === 'luxury_clothing_shop' ||
    serviceKey === 'gsm_shop' ||
    serviceKey === 'restaurant_vip';

  const r = Math.random() + (isEveningPeak ? 0.07 : 0) + (isHighValueShop ? 0.14 : 0);

  let raw = 1200;
  if (r < 0.27) {
    // Thin register (just emptied / morning)
    raw = randInt(400, 1450);
  } else if (r < 0.64) {
    // Standard daily register cash
    raw = randInt(1500, 4900);
  } else if (r < 0.88) {
    // Busy day + backup drawer
    raw = randInt(5000, 9800);
  } else {
    // Huge haul right before cash collection / under-counter cashbox
    raw = randInt(9900, 15000);
  }

  // Round to realistic 10 PLN bills while staying strictly within [400, 15000]
  return clamp(Math.round(raw / 10) * 10, 400, 15000);
}

export function createShopRobberySession(
  state: SaveGame,
  params: {
    shopId: string;
    shopName: string;
    serviceKey: string;
  }
): { session: ShopRobberySession | null; error?: string } {
  const weapon = getPlayerRobberyWeapon(state);
  if (!weapon) {
    return {
      session: null,
      error:
        'Potrzebujesz broni (nóż albo pistolet gazowy ze sklepu Militaria), żeby napaść na sklep!',
    };
  }

  const hasBalaclava = Boolean(state.equippedGear?.balaclavaId);
  const hasGloves = Boolean(state.equippedGear?.glovesId);

  const pRoll = Math.random();
  const personality: ShopClerkPersonality =
    pRoll < 0.36
      ? 'terrified'
      : pRoll < 0.66
        ? 'nervous'
        : pRoll < 0.86
          ? 'calm'
          : 'stubborn';

  const clerkName = CLERK_NAMES[Math.floor(Math.random() * CLERK_NAMES.length)];
  const isDay = state.currentTimeMinutes >= 390 && state.currentTimeMinutes <= 1260;
  const witnessesCount = isDay ? randInt(0, 3) : randInt(0, 1);
  const registerCashTotal = rollShopCashRegisterPln(
    params.serviceKey,
    state.currentTimeMinutes
  );

  const roleLabel =
    params.serviceKey === 'zabka'
      ? 'Kasjer Żabki'
      : params.serviceKey === 'pharmacy'
        ? 'Farmaceuta przy kasie'
        : params.serviceKey === 'gas_station'
          ? 'Obsługa kasy stacji'
          : 'Sprzedawca za ladą';

  const initialDialogue = hasBalaclava
    ? '„Hej! Zdejmij tę kominiarkę! Czego tu szukasz?!”'
    : '„Dzień dobry... Halo, w czym mogę pomóc? Dlaczego tak na mnie patrzysz?”';

  const session: ShopRobberySession = {
    id: makeUid('srob'),
    shopId: params.shopId,
    shopName: params.shopName,
    serviceKey: params.serviceKey,
    weapon,
    hasBalaclava,
    hasGloves,
    clerk: {
      name: clerkName,
      roleLabel,
      personality,
      personalityLabel: CLERK_PERSONALITY_LABELS[personality],
    },
    stage: 'entering',
    fearLevel: hasBalaclava ? 22 : 10,
    weaponShown: false,
    deathThreatened: false,
    silentAlarmTriggered: false,
    witnessesCount,
    registerCashTotal,
    cashTaken: 0,
    clerkDialogue: initialDialogue,
    statusNote: `Stoisz przy kasie (${params.shopName}). Najpierw wyciągnij i pokaż broń, potem groź zabiciem i każ oddać całą gotówkę z kasy!`,
    actionLog: [
      {
        id: makeUid('log'),
        actor: 'system',
        text: `Podchodzisz do lady w ${params.shopName}. Broń gotowa: ${weapon.icon} ${weapon.name}.`,
      },
      {
        id: makeUid('log'),
        actor: 'clerk',
        text: `${clerkName}: ${initialDialogue}`,
      },
    ],
    stressAccumulated: 5,
    finished: false,
  };

  return { session };
}

export function applyShopRobberyAction(
  session: ShopRobberySession,
  action: ShopRobberyAction
): ShopRobberySession {
  if (session.finished) return session;

  const isGun = session.weapon.kind === 'firearm';
  const nextLog = [...session.actionLog];

  // 1. SHOW WEAPON
  if (action === 'show_weapon') {
    const baseGain = isGun ? 46 : 36;
    const maskBonus = session.hasBalaclava ? 10 : 0;
    const persMod =
      session.clerk.personality === 'terrified'
        ? 14
        : session.clerk.personality === 'stubborn'
          ? -12
          : 0;
    const nextFear = clamp(session.fearLevel + baseGain + maskBonus + persMod, 0, 100);

    const playerLine = isGun
      ? `Wyciągasz ${session.weapon.name} i kładziesz palec na spuście: „TO JEST NAPAD! RĘCE NA LADĘ!”`
      : `Wyciągasz ${session.weapon.name} zza kurtki i machasz przed twarzą kasjera: „TO NAPAD! ANI RUCHU!”`;

    const clerkLine =
      session.clerk.personality === 'stubborn'
        ? '„Spokojnie, człowieku! Tu wszędzie są kamery... Nie rób głupstw!”'
        : '„O Boże! Tylko nie rób mi krzywdy! Ręce mam w górze!”';

    nextLog.push(
      { id: makeUid('log'), actor: 'player', text: playerLine },
      { id: makeUid('log'), actor: 'clerk', text: `${session.clerk.name}: ${clerkLine}` }
    );

    return {
      ...session,
      stage: 'weapon_shown',
      weaponShown: true,
      fearLevel: nextFear,
      clerkDialogue: clerkLine,
      statusNote:
        'Pokazałeś broń! Teraz zagroź zabiciem, żeby całkowicie złamać opór kasjera i kazać mu oddać WSZYSTKIE pieniądze z kasy.',
      actionLog: nextLog,
      stressAccumulated: session.stressAccumulated + 7,
    };
  }

  // 2. THREATEN TO KILL (available right after showing weapon)
  if (action === 'threaten_kill') {
    const killGain = isGun ? 52 : 46;
    const persMod =
      session.clerk.personality === 'stubborn'
        ? -4
        : session.clerk.personality === 'terrified'
          ? 15
          : 6;
    const nextFear = clamp(session.fearLevel + killGain + persMod, 0, 100);

    // Small chance a stubborn clerk hits silent alarm under extreme panic
    const alarmNow =
      session.silentAlarmTriggered ||
      (session.clerk.personality === 'stubborn' && Math.random() < 0.32);

    const playerLine = isGun
      ? `Celujesz lufą prosto w głowę kasjera: „OTWIERAJ KASĘ NATYCHMIAST ALBO CIĘ TU ZABIJĘ! MASZ 3 SEKUNDY!”`
      : `Przykładasz ostrze blisko szyi kasjera: „ODDAWAJ CAŁY UTARG ALBO CIĘ TU ZARŻNĘ! NIE ŻARTUJĘ!”`;

    const clerkLine =
      nextFear >= 80
        ? '„BŁAGAM, NIE ZABIJAJ MNIE!! Mam rodzinę! Już otwieram kasę, oddam wszystko co do grosza!!”'
        : '„Dobra, dobra, tylko mnie nie zabijaj!! Otwieram szufladę, bierz pieniądze i wyjdź stąd!”';

    nextLog.push(
      { id: makeUid('log'), actor: 'player', text: playerLine },
      { id: makeUid('log'), actor: 'clerk', text: `${session.clerk.name}: ${clerkLine}` }
    );

    if (alarmNow && !session.silentAlarmTriggered) {
      nextLog.push({
        id: makeUid('log'),
        actor: 'system',
        text: '⚠️ Kasjer w panice potrącił kolanem cichy przycisk alarmowy pod ladą! Zbieraj gotówkę i uciekaj!',
      });
    }

    return {
      ...session,
      stage: 'death_threatened',
      weaponShown: true,
      deathThreatened: true,
      silentAlarmTriggered: alarmNow,
      fearLevel: nextFear,
      clerkDialogue: clerkLine,
      statusNote:
        'Kasjer jest całkowicie sparaliżowany strachem! Każ mu oddać WSZYSTKIE pieniądze z kasy!',
      actionLog: nextLog,
      stressAccumulated: session.stressAccumulated + 12,
    };
  }

  // 3. VERBAL THREAT (weaker intimidation)
  if (action === 'threaten_verbal') {
    const gain = session.weaponShown ? 20 : 12;
    const nextFear = clamp(session.fearLevel + gain, 0, 100);
    const alarmNow =
      session.silentAlarmTriggered ||
      (!session.weaponShown && Math.random() < 0.35);

    const playerLine = 'Uderzasz pięścią w ladę: „Szybko, otwieraj kasę i nie kombinuj!”';
    const clerkLine = session.weaponShown
      ? '„Już, już... trzęsą mi się ręce, nie krzycz na mnie!”'
      : '„Chyba żartujesz! Bez broni mnie nie nastraszysz, zaraz dzwonię na policję!”';

    nextLog.push(
      { id: makeUid('log'), actor: 'player', text: playerLine },
      { id: makeUid('log'), actor: 'clerk', text: `${session.clerk.name}: ${clerkLine}` }
    );

    if (alarmNow && !session.silentAlarmTriggered) {
      nextLog.push({
        id: makeUid('log'),
        actor: 'system',
        text: '🚨 Kasjer nacisnął cichy alarm pod ladą! Pokaż broń i groź zabiciem zanim przyjedzie patrol!',
      });
    }

    return {
      ...session,
      fearLevel: nextFear,
      silentAlarmTriggered: alarmNow,
      clerkDialogue: clerkLine,
      statusNote: session.weaponShown
        ? 'Zastraszyłeś kasjera słownie — groź zabiciem albo żądaj całej gotówki z kasy.'
        : 'Same krzyki to za mało — pokaż broń!',
      actionLog: nextLog,
      stressAccumulated: session.stressAccumulated + 4,
    };
  }

  // 4. DEMAND ALL MONEY FROM THE CASH REGISTER (400 - 15 000 PLN)
  if (action === 'demand_all_cash') {
    if (!session.weaponShown) {
      const clerkLine = '„Wynoś się stąd, bo wcisnę alarm!”';
      nextLog.push(
        { id: makeUid('log'), actor: 'player', text: '„Dawaj wszystkie pieniądze z kasy!”' },
        { id: makeUid('log'), actor: 'clerk', text: `${session.clerk.name}: ${clerkLine}` }
      );
      return {
        ...session,
        clerkDialogue: clerkLine,
        statusNote: 'Najpierw wyciągnij i pokaż broń — bez tego kasjer nie otworzy kasy!',
        actionLog: nextLog,
      };
    }

    // If stubborn clerk and player hasn't threatened death yet and fear < 65, clerk stalls & pushes you to threaten death
    if (!session.deathThreatened && session.fearLevel < 65) {
      const alarmNow = session.silentAlarmTriggered || Math.random() < 0.3;
      const clerkLine =
        '„Kasa jest na zamek czasowy... nie mogę otworzyć... proszę, odejdź!”';
      nextLog.push(
        {
          id: makeUid('log'),
          actor: 'player',
          text: '„Otwieraj kasę i oddawaj wszystkie pieniądze!”',
        },
        { id: makeUid('log'), actor: 'clerk', text: `${session.clerk.name}: ${clerkLine}` }
      );
      if (alarmNow && !session.silentAlarmTriggered) {
        nextLog.push({
          id: makeUid('log'),
          actor: 'system',
          text: '🚨 Kasjer gra na czas i wcisnął cichy przycisk 112! Zagroź zabiciem, żeby od razu oddał kasę!',
        });
      }
      return {
        ...session,
        silentAlarmTriggered: alarmNow,
        clerkDialogue: clerkLine,
        statusNote:
          'Kasjer próbuje grać na czas! Użyj opcji „Groź zabiciem”, aby natychmiast złamać jego opór!',
        actionLog: nextLog,
        stressAccumulated: session.stressAccumulated + 6,
      };
    }

    // Success! Clerk opens the cash register and hands over ALL cash (400 - 15 000 PLN)
    // If death threat was used, clerk also dumps hidden backup bills from under the drawer (100% of registerCashTotal)
    // Otherwise 82-95% of registerCashTotal (still strictly clamped >= 400)
    const payout = session.deathThreatened
      ? session.registerCashTotal
      : clamp(Math.round((session.registerCashTotal * (0.82 + Math.random() * 0.13)) / 10) * 10, 400, 15000);

    const playerLine =
      '„DAWAJ WSZYSTKIE PIENIĄDZE Z KASY! KAŻDY BANKNOT, I Z POD SPODU TEŻ — JUŻ!”';
    const clerkLine =
      payout >= 9000
        ? `„Bierz wszystko! Tu jest cały utarg przed odbiorem konwoju — ${payout.toLocaleString('pl-PL')} zł! Tylko już idź!”`
        : payout <= 1300
          ? `„Naprawdę nie mam więcej, dopiero co zabrali utarg! Tu jest tylko ${payout.toLocaleString('pl-PL')} zł, sprawdź sam!”`
          : `„Masz wszystko z kasy — ${payout.toLocaleString('pl-PL')} zł! Błagam, nic mi nie rób!”`;

    nextLog.push(
      { id: makeUid('log'), actor: 'player', text: playerLine },
      { id: makeUid('log'), actor: 'clerk', text: `${session.clerk.name}: ${clerkLine}` },
      {
        id: makeUid('log'),
        actor: 'system',
        text: `💵 Zgarnąłeś całą gotówkę z kasy: +${payout.toLocaleString('pl-PL')} zł! Uciekaj ze sklepu zanim zjawi się policja!`,
      }
    );

    return {
      ...session,
      stage: 'loot_collected',
      cashTaken: payout,
      clerkDialogue: clerkLine,
      statusNote: `Opróżniłeś całą kasę (+${payout.toLocaleString('pl-PL')} zł)! Kliknij „Uciekaj z łupem”, aby zniknąć ze sklepu.`,
      actionLog: nextLog,
      stressAccumulated: session.stressAccumulated + 10,
      finished: true,
    };
  }

  // 5. FLEE / ABORT
  return {
    ...session,
    stage: 'alarm_fled',
    statusNote: 'Przerwałeś napad i wybiegłeś ze sklepu.',
    finished: true,
  };
}

function deriveLegalStatusSimple(legal: LegalState): LegalState['status'] {
  if (legal.prisonSentence && legal.prisonSentence.remainingMinutes > 0) return 'SKAZANY';
  if (legal.wantedByPolice) return 'POSZUKIWANY';
  if (legal.activeInvestigation) return 'PODEJRZANY';
  return 'NIEPOSZUKIWANY';
}

/**
 * Commits a completed shop/Żabka armed robbery to SaveGame:
 * adds cash to cashBalance, logs crime/events, and escalates CCTV/112/police wanted state.
 */
export function commitShopRobberyToSave(
  state: SaveGame,
  session: ShopRobberySession,
  wasDaylight: boolean
): {
  nextState: SaveGame;
  message: string;
  wantedLevelAfter: number;
  dispatchPoliceNow: boolean;
} {
  const cash = Math.max(0, Math.round(session.cashTaken));
  const curLegal = state.legal;

  // If player aborted before showing weapon & took 0 cash -> no crime committed
  if (cash === 0 && !session.weaponShown && !session.silentAlarmTriggered) {
    return {
      nextState: state,
      message: `Wyszedłeś ze sklepu (${session.shopName}) bez napadu.`,
      wantedLevelAfter: curLegal?.wantedLevel || 0,
      dispatchPoliceNow: false,
    };
  }

  const hasBalaclava = session.hasBalaclava;
  const hasGloves = session.hasGloves;
  const reportedImmediately =
    !hasBalaclava ||
    session.silentAlarmTriggered ||
    session.witnessesCount >= 2 ||
    cash >= 7500;

  const wantedDelta =
    cash >= 10000
      ? 3
      : session.deathThreatened || !hasBalaclava || session.silentAlarmTriggered
        ? 2
        : 1;

  const estimatedFine = clamp(Math.round(4000 + cash * 1.25), 4000, 28000);
  const estimatedPrisonDays = clamp(
    Math.round(540 + cash * 0.14 + (session.deathThreatened ? 180 : 0)),
    540,
    2555
  );

  const crimeTitle =
    cash > 0
      ? `Napad z bronią na sklep: ${session.shopName} (+${cash.toLocaleString('pl-PL')} zł)`
      : `Usiłowanie napadu z bronią: ${session.shopName}`;

  const crimeDesc =
    cash > 0
      ? `Zastraszenie obsługi (${session.clerk.name}) przy użyciu ${session.weapon.name}${
          session.deathThreatened ? ' z groźbą pozbawienia życia' : ''
        } i zabór ${cash.toLocaleString('pl-PL')} zł z kasy fiskalnej (${session.shopName}).`
      : `Groźba użycia broni (${session.weapon.name}) wobec obsługi sklepu ${session.shopName}.`;

  const caseNumber = `II K ${120 + Math.floor(Math.random() * 860)}/26`;
  const assignedJudge = pickJudgeForCase(cash + state.currentTimeMinutes + session.witnessesCount * 17);
  const evidenceItems = [
    `Zeznanie kasjera (${session.clerk.name}) — ${session.shopName}`,
    ...(hasBalaclava
      ? ['Nagranie CCTV ze sklepu (sprawca w kominiarce — brak rysopisu twarzy)']
      : ['⚠️ Wyraźne nagranie twarzy z kamer CCTV nad kasą (bezpośrednia identyfikacja)']),
    ...(hasGloves
      ? ['Brak odcisków palców na ladzie (sprawca miał rękawiczki)']
      : ['Zabezpieczone odciski palców przy kasie fiskalnej']),
    ...(session.silentAlarmTriggered
      ? ['Zapis z cichego przycisku alarmowego 112']
      : []),
  ];

  const courtCase: CourtCaseRecord = {
    id: makeUid('case_shop'),
    caseNumber,
    filedDate: state.currentDate,
    charges: [
      crimeTitle,
      session.deathThreatened
        ? 'Art. 280 § 2 KK — Rozbój z bronią i groźbą zabójstwa'
        : 'Art. 280 § 1 KK — Rozbój w placówce handlowej',
    ],
    summary: crimeDesc,
    severity: 'car_theft',
    status: 'awaiting_plea',
    proceedingStatus: 'PODEJRZANY',
    basePrisonDays: estimatedPrisonDays,
    baseFineAmount: estimatedFine,
    victimDamagesPln: cash,
    judgeProfile: assignedJudge,
    evidenceStrength: !hasBalaclava ? 'strong' : 'weak',
    evidenceItems,
  };

  const nextWantedLevel = clamp(
    Math.max(curLegal.wantedLevel || 0, 0) + wantedDelta,
    1,
    5
  );

  let nextLegal: LegalState;
  if (!hasBalaclava || session.silentAlarmTriggered) {
    const nextRegistry = updateCaseRegistryStatus(
      curLegal.caseRegistry,
      caseNumber,
      'PODEJRZANY',
      state.currentDate,
      'Rozbój z ustalonym rysopisem / alarmem',
      !hasBalaclava
        ? `Kamery CCTV w ${session.shopName} zarejestrowały twarz sprawcy — wszczęto poszukiwania.`
        : `Uruchomiono cichy alarm napadowy w ${session.shopName} — patrole szukają podejrzanego.`,
      {
        title: crimeTitle,
        crimeCategory: 'Rozbój w sklepie (Art. 280 KK)',
        perpetratorKnown: true,
        evidenceSummary: evidenceItems,
        judgeName: assignedJudge.name,
        judgeStyle: assignedJudge.style,
      }
    );
    const updated: LegalState = {
      ...curLegal,
      wantedByPolice: true,
      wantedLevel: nextWantedLevel,
      wantedReason: crimeTitle,
      wantedSeverity: 'car_theft',
      wantedEstimatedFine: Math.max(curLegal.wantedEstimatedFine || 0, estimatedFine),
      wantedEstimatedPrisonDays: Math.min(
        3650,
        Math.max(curLegal.wantedEstimatedPrisonDays || 0, estimatedPrisonDays)
      ),
      pendingCourtCases: [courtCase, ...(curLegal.pendingCourtCases || [])],
      caseRegistry: nextRegistry,
      lastLegalNotice: {
        id: makeUid('ln_shop'),
        text: !hasBalaclava
          ? `🚨 112: Kamery CCTV w ${session.shopName} nagrały Twoją twarz! Status sprawy: PODEJRZANY / POSZUKIWANY (${'★'.repeat(nextWantedLevel)}).`
          : `🚨 112: Alarm napadowy w ${session.shopName}! Radiowozy jadą na miejsce (${'★'.repeat(nextWantedLevel)}).`,
        tone: 'danger',
        date: state.currentDate,
      },
    };
    nextLegal = { ...updated, status: deriveLegalStatusSimple(updated) };
  } else {
    // Masked perpetrator without silent alarm -> unknown perpetrator investigation (NOT wanted yet!)
    const invHours = 12 + Math.floor(Math.random() * 14);
    const idChance = hasGloves ? 0.14 : 0.36;
    const invStatus = hasGloves && session.witnessesCount === 0 ? 'NIEWYKRYTA' : 'W_TRAKCIE_DOCHODZENIA';
    const nextRegistry = updateCaseRegistryStatus(
      curLegal.caseRegistry,
      caseNumber,
      invStatus,
      state.currentDate,
      'Zgłoszenie rozboju — sprawca nieustalony',
      hasGloves
        ? `Sprawca w kominiarce i rękawiczkach (${session.shopName}). Policja nie ustaliła tożsamości sprawcy — brak podstaw do zatrzymania.`
        : `Sprawca w kominiarce (${session.shopName}). Policja zabezpiecza ślady i prowadzi dochodzenie w sprawie.`,
      {
        title: crimeTitle,
        crimeCategory: 'Rozbój w sklepie — sprawca nieznany',
        perpetratorKnown: false,
        evidenceSummary: evidenceItems,
      }
    );
    const updated: LegalState = {
      ...curLegal,
      wantedLevel: Math.max(curLegal.wantedLevel || 0, reportedImmediately ? 1 : 0),
      caseRegistry: nextRegistry,
      activeInvestigation: curLegal.activeInvestigation ?? {
        id: makeUid('inv_shop'),
        crimeLabel: crimeTitle,
        startedDate: state.currentDate,
        totalMinutes: invHours * 60,
        remainingMinutes: invHours * 60,
        identificationChance: idChance,
        wasDaylight,
        alarmTriggered: false,
        severity: 'car_theft',
        estimatedFine,
        estimatedPrisonDays,
        proceedingStatus: invStatus,
        perpetratorIdentified: false,
        hasWitnesses: session.witnessesCount > 0,
        hasCctvFootage: false,
        hasFingerprints: !hasGloves,
        caseRegistryId: caseNumber,
      },
      lastLegalNotice: {
        id: makeUid('ln_shop'),
        text: `🚔 Zgłoszono napad na ${session.shopName} (sprawca nieznany — ${invStatus === 'NIEWYKRYTA' ? 'NIEWYKRYTA' : 'W TRAKCIE DOCHODZENIA'}). Bez dowodów tożsamości policja nie może Cię zatrzymać.`,
        tone: 'warning',
        date: state.currentDate,
      },
    };
    nextLegal = { ...updated, status: deriveLegalStatusSimple(updated) };
  }

  const eventItem: LifeEventItem = {
    id: makeUid('ev_shop_rob'),
    date: state.currentDate,
    title:
      cash > 0
        ? `Napad na ${session.shopName}: +${cash.toLocaleString('pl-PL')} zł`
        : `Nieudany napad na ${session.shopName}`,
    description: crimeDesc,
    tone: cash > 0 ? 'warning' : 'negative',
    amount: cash > 0 ? cash : undefined,
  };

  const nextState: SaveGame = {
    ...state,
    cashBalance: (state.cashBalance || 0) + cash,
    stress: clamp((state.stress || 0) + session.stressAccumulated, 0, 100),
    illegalEarningsTotal: (state.illegalEarningsTotal || 0) + cash,
    recentCrimeInStolenOrLoot: cash > 0 ? true : state.recentCrimeInStolenOrLoot,
    legal: nextLegal,
    events: [eventItem, ...(state.events || [])].slice(0, 120),
  };

  const dispatchPoliceNow = !hasBalaclava || session.silentAlarmTriggered || nextWantedLevel >= 2;

  const message =
    cash > 0
      ? `💵 Napad na ${session.shopName} udany! Zgarnięto +${cash.toLocaleString('pl-PL')} zł z kasy.${
          !hasBalaclava
            ? ' 🚨 Kamery CCTV nagrały Twoją twarz — uciekaj przed policją!'
            : session.silentAlarmTriggered
              ? ' 🚨 Cichy alarm 112 uruchomiony — radiowóz w drodze!'
              : ' 🎭 Kominiarka ukryła Twoją twarz — oddal się z okolicy!'
        }`
      : `🚨 Uciekłeś z ${session.shopName} bez łupu — kasjer powiadomił policję!`;

  return {
    nextState,
    message,
    wantedLevelAfter: nextLegal.wantedLevel || 0,
    dispatchPoliceNow,
  };
}
