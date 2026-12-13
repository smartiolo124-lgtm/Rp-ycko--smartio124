import { getExactAge } from './catalog';
import { getHomeLayoutForBuildingId, getHomeLayoutForPropertyId, getParentsHomeWorldLayout, PARENTS_HOME_ID, PARENTS_HOME_WORLD_LAYOUT } from './liveWorld';
import { DEFAULT_PROPERTY_ID, getPropertyById } from './realEstate';
import { PropertyId, SaveGame } from './types';

// ============================================================================
// ADULTHOOD (18TH BIRTHDAY), MOVING OUT, LIVING WITH PARENTS & HOMELESS SYSTEM
// ============================================================================

export type LivingStatus = 'parents' | 'rented' | 'owned' | 'homeless';

export const LIVING_STATUS_LABELS: Record<LivingStatus, string> = {
  parents: 'Mieszka z rodzicami',
  rented: 'Wynajem mieszkania / domu',
  owned: 'Własna nieruchomość',
  homeless: 'BEZDOMNY',
};

export const PARENTS_HOME_ADDRESS = 'Dom rodzinny · ul. Słoneczna 12, Stare Miasto';
export const HOMELESS_ADDRESS = 'Brak stałego adresu (Bezdomny)';
export const PARENTS_EVICTION_TRUST_THRESHOLD = 20;
export const PARENTS_RETURN_MIN_TRUST = 45;

export interface AdulthoodHousingState {
  livingStatus: LivingStatus;
  /** True ONLY once when character reaches 18th birthday until user picks Stay / Move Out */
  adulthoodChoicePending: boolean;
  /** Permanently true once the 18+ choice was completed (never shown again on reload) */
  adulthoodChoiceCompleted: boolean;
  adulthoodChoiceDate: string | null;
  /** Official residential address shown in UI and mObywatel/housing cards */
  currentAddress: string;
  /** Tracks an actual independent rental contract separate from parents' home */
  activeRentalPropertyId: PropertyId | null;
  /** Date when character became homeless (if currently homeless) */
  homelessSinceDate: string | null;
  /** Triggers the dedicated "⚠️ NIE MASZ MIEJSCA ZAMIESZKANIA" modal once after moving out homeless */
  homelessWarningPending: boolean;
  /** True if parents automatically kicked player out due to low trust (<20%) or heavy court conviction */
  kickedOutByParents: boolean;
  kickedOutDate: string | null;
  kickedOutReason: string | null;
  kickedOutNoticePending: boolean;
}

export interface AvailableMoveOutProperty {
  propertyId: PropertyId;
  mode: 'owned' | 'rented';
  name: string;
  shortName: string;
  address: string;
  monthlyCost: number;
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getPropertyFormattedAddress(propertyId: PropertyId): string {
  const prop = getPropertyById(propertyId);
  return `${prop.address} · ${prop.district}`;
}

function resolveParentsAddressForSave(save: Partial<SaveGame>): string {
  const addr = save.familyProfile?.residence?.address;
  return addr ? `Dom rodzinny · ${addr}` : PARENTS_HOME_ADDRESS;
}

function resolveParentsLayoutForSave(save: Partial<SaveGame>) {
  const bId = save.familyProfile?.residence?.buildingId;
  if (bId && bId !== PARENTS_HOME_ID) {
    const l = getHomeLayoutForBuildingId(bId);
    if (l) return l;
  }
  return PARENTS_HOME_WORLD_LAYOUT;
}

/**
 * Safely returns or migrates AdulthoodHousingState for any save (including legacy saves).
 * Per user preference: existing saves already >= 18 default to living with parents
 * (unless they already own/rent an independent property) with adulthoodChoiceCompleted = true,
 * so no forced popup interrupts loading — they can move out manually at any time.
 */
export function getAdulthoodHousingState(save: SaveGame): AdulthoodHousingState {
  const existing = save.adulthoodHousing;
  const parentsAddr = resolveParentsAddressForSave(save);
  if (existing && typeof existing.livingStatus === 'string') {
    return {
      livingStatus: existing.livingStatus,
      adulthoodChoicePending: Boolean(existing.adulthoodChoicePending),
      adulthoodChoiceCompleted: Boolean(existing.adulthoodChoiceCompleted),
      adulthoodChoiceDate: existing.adulthoodChoiceDate ?? null,
      currentAddress:
        existing.livingStatus === 'parents'
          ? parentsAddr
          : existing.currentAddress ||
            (existing.livingStatus === 'homeless'
              ? HOMELESS_ADDRESS
              : getPropertyFormattedAddress(save.realEstate?.propertyId || DEFAULT_PROPERTY_ID)),
      activeRentalPropertyId: existing.activeRentalPropertyId ?? null,
      homelessSinceDate: existing.homelessSinceDate ?? null,
      homelessWarningPending: Boolean(existing.homelessWarningPending),
      kickedOutByParents: Boolean(existing.kickedOutByParents),
      kickedOutDate: existing.kickedOutDate ?? null,
      kickedOutReason: existing.kickedOutReason ?? null,
      kickedOutNoticePending: Boolean(existing.kickedOutNoticePending),
    };
  }

  const age = getExactAge(save.birthDate, save.currentDate).years;
  const isAdult = age >= 18;
  const re = save.realEstate;

  if (re && re.mode === 'owned' && Array.isArray(re.ownedPropertyIds) && re.ownedPropertyIds.includes(re.propertyId)) {
    return {
      livingStatus: 'owned',
      adulthoodChoicePending: false,
      adulthoodChoiceCompleted: isAdult,
      adulthoodChoiceDate: isAdult ? save.currentDate : null,
      currentAddress: getPropertyFormattedAddress(re.propertyId),
      activeRentalPropertyId: null,
      homelessSinceDate: null,
      homelessWarningPending: false,
      kickedOutByParents: false,
      kickedOutDate: null,
      kickedOutReason: null,
      kickedOutNoticePending: false,
    };
  }

  if (re && re.propertyId !== DEFAULT_PROPERTY_ID && re.mode === 'rent') {
    return {
      livingStatus: 'rented',
      adulthoodChoicePending: false,
      adulthoodChoiceCompleted: isAdult,
      adulthoodChoiceDate: isAdult ? save.currentDate : null,
      currentAddress: getPropertyFormattedAddress(re.propertyId),
      activeRentalPropertyId: re.propertyId,
      homelessSinceDate: null,
      homelessWarningPending: false,
      kickedOutByParents: false,
      kickedOutDate: null,
      kickedOutReason: null,
      kickedOutNoticePending: false,
    };
  }

  return {
    livingStatus: 'parents',
    adulthoodChoicePending: false,
    adulthoodChoiceCompleted: isAdult,
    adulthoodChoiceDate: isAdult ? save.currentDate : null,
    currentAddress: parentsAddr,
    activeRentalPropertyId: null,
    homelessSinceDate: null,
    homelessWarningPending: false,
    kickedOutByParents: false,
    kickedOutDate: null,
    kickedOutReason: null,
    kickedOutNoticePending: false,
  };
}

export function isPlayerHomeless(save: SaveGame): boolean {
  return getAdulthoodHousingState(save).livingStatus === 'homeless';
}

export function isPlayerLivingWithParents(save: SaveGame): boolean {
  return getAdulthoodHousingState(save).livingStatus === 'parents';
}

export function getPlayerAvailableMoveOutProperties(save: SaveGame): AvailableMoveOutProperty[] {
  const ah = getAdulthoodHousingState(save);
  const re = save.realEstate;
  const list: AvailableMoveOutProperty[] = [];
  const seen = new Set<PropertyId>();

  if (re && Array.isArray(re.ownedPropertyIds)) {
    for (const pid of re.ownedPropertyIds) {
      if (seen.has(pid)) continue;
      seen.add(pid);
      const spec = getPropertyById(pid);
      list.push({
        propertyId: pid,
        mode: 'owned',
        name: spec.name,
        shortName: spec.shortName,
        address: getPropertyFormattedAddress(pid),
        monthlyCost: spec.utilitiesMonthly,
      });
    }
  }

  if (ah.activeRentalPropertyId && !seen.has(ah.activeRentalPropertyId)) {
    const pid = ah.activeRentalPropertyId;
    seen.add(pid);
    const spec = getPropertyById(pid);
    list.push({
      propertyId: pid,
      mode: 'rented',
      name: spec.name,
      shortName: spec.shortName,
      address: getPropertyFormattedAddress(pid),
      monthlyCost: spec.rentMonthly,
    });
  } else if (
    re &&
    re.mode === 'rent' &&
    re.propertyId !== DEFAULT_PROPERTY_ID &&
    !seen.has(re.propertyId)
  ) {
    const pid = re.propertyId;
    seen.add(pid);
    const spec = getPropertyById(pid);
    list.push({
      propertyId: pid,
      mode: 'rented',
      name: spec.name,
      shortName: spec.shortName,
      address: getPropertyFormattedAddress(pid),
      monthlyCost: spec.rentMonthly,
    });
  }

  return list;
}

/**
 * Triggered strictly once when the player crosses from age 17 to 18.
 */
export function triggerEighteenthBirthdayChoice(save: SaveGame): SaveGame {
  const ah = getAdulthoodHousingState(save);
  if (ah.adulthoodChoiceCompleted || ah.adulthoodChoicePending) {
    return save;
  }
  return {
    ...save,
    adulthoodHousing: {
      ...ah,
      adulthoodChoicePending: true,
    },
  };
}

/**
 * Choice 1: ZOSTAJĘ Z RODZICAMI — free living at family home, can move out anytime later.
 */
export function chooseStayWithParents(save: SaveGame): {
  ok: boolean;
  nextState: SaveGame;
  message: string;
} {
  const ah = getAdulthoodHousingState(save);
  const nextAh: AdulthoodHousingState = {
    ...ah,
    livingStatus: 'parents',
    adulthoodChoicePending: false,
    adulthoodChoiceCompleted: true,
    adulthoodChoiceDate: ah.adulthoodChoiceDate || save.currentDate,
    currentAddress: resolveParentsAddressForSave(save),
    homelessSinceDate: null,
    homelessWarningPending: false,
  };

  return {
    ok: true,
    nextState: {
      ...save,
      housing: 'parents',
      adulthoodHousing: nextAh,
      events: [
        {
          id: uid('ev_stay_parents'),
          date: save.currentDate,
          title: 'Decyzja po 18. urodzinach: Zostajesz z rodzicami',
          description:
            'Nadal mieszkasz za darmo w domu rodzinnym bez kosztów wynajmu i zakupu nieruchomości. Możesz się wyprowadzić w dowolnym momencie.',
          tone: 'positive' as const,
        },
        ...save.events,
      ].slice(0, 120),
    },
    message: 'Zostajesz w domu rodzinnym za darmo (0 zł czynszu). Możesz wyprowadzić się w dowolnym momencie.',
  };
}

/**
 * Choice 2: WYPROWADZAM SIĘ — checks owned properties & active rental contracts.
 * If player owns/rents a property -> moves into it and updates address.
 * If player has NO property and NO active lease -> DOES NOT auto-assign any building;
 * removes parents' home, sets status BEZDOMNY, and shows the mandatory homeless warning.
 */
export function chooseMoveOutFromParents(
  save: SaveGame,
  preferredPropertyId?: PropertyId
): {
  ok: boolean;
  becameHomeless: boolean;
  nextState: SaveGame;
  message: string;
} {
  const ah = getAdulthoodHousingState(save);
  const available = getPlayerAvailableMoveOutProperties(save);

  if (available.length > 0) {
    const target =
      (preferredPropertyId ? available.find((p) => p.propertyId === preferredPropertyId) : null) ||
      available[0];

    const re = save.realEstate || {
      propertyId: target.propertyId,
      mode: target.mode === 'owned' ? 'owned' : 'rent',
      ownedPropertyIds: target.mode === 'owned' ? [target.propertyId] : [],
      evictionWarnings: 0,
      extraGarageSlots: 0,
    };

    const nextAh: AdulthoodHousingState = {
      ...ah,
      livingStatus: target.mode,
      adulthoodChoicePending: false,
      adulthoodChoiceCompleted: true,
      adulthoodChoiceDate: ah.adulthoodChoiceDate || save.currentDate,
      currentAddress: target.address,
      activeRentalPropertyId: target.mode === 'rented' ? target.propertyId : ah.activeRentalPropertyId,
      homelessSinceDate: null,
      homelessWarningPending: false,
    };

    const targetLayout = getHomeLayoutForPropertyId(target.propertyId);
    const hasOwnedCars = (save.ownedCars || []).some((c) => !c.confiscatedByPolice);

    return {
      ok: true,
      becameHomeless: false,
      nextState: {
        ...save,
        housing: 'rent',
        realEstate: {
          ...re,
          propertyId: target.propertyId,
          mode: target.mode === 'owned' ? 'owned' : 'rent',
          evictionWarnings: 0,
        },
        adulthoodHousing: nextAh,
        playerLocation: {
          zone: 'zewnatrz',
          label: target.address,
          x: targetLayout.doorOutsidePos.x,
          y: targetLayout.doorOutsidePos.y,
        },
        parkedVehiclePos: hasOwnedCars
          ? {
              x: targetLayout.drivewaySpot.x,
              y: targetLayout.drivewaySpot.y,
              angle: targetLayout.drivewaySpot.angle,
              locationId: 'home',
            }
          : save.parkedVehiclePos,
        events: [
          {
            id: uid('ev_moveout_prop'),
            date: save.currentDate,
            title: `Wyprowadzka na swoje: ${target.shortName}`,
            description: `Rozpocząłeś samodzielne życie pod nowym adresem: ${target.address}.`,
            tone: 'positive' as const,
          },
          ...save.events,
        ].slice(0, 120),
      },
      message: `Wyprowadziłeś się na swoje! Aktualny adres: ${target.address}.`,
    };
  }

  // NO owned property and NO active lease -> BEZDOMNY (zero automatic home assignment!)
  const nextAh: AdulthoodHousingState = {
    ...ah,
    livingStatus: 'homeless',
    adulthoodChoicePending: false,
    adulthoodChoiceCompleted: true,
    adulthoodChoiceDate: ah.adulthoodChoiceDate || save.currentDate,
    currentAddress: HOMELESS_ADDRESS,
    activeRentalPropertyId: null,
    homelessSinceDate: ah.homelessSinceDate || save.currentDate,
    homelessWarningPending: true,
  };

  return {
    ok: true,
    becameHomeless: true,
    nextState: {
      ...save,
      housing: 'rent',
      adulthoodHousing: nextAh,
      playerLocation: {
        zone: 'zewnatrz',
        label: 'Na ulicy (Bezdomny)',
        x: getParentsHomeWorldLayout(save).doorOutsidePos.x,
        y: getParentsHomeWorldLayout(save).doorOutsidePos.y,
      },
      stress: Math.min(100, Math.round((save.stress || 0) + 12)),
      happiness: Math.max(0, Math.round((save.happiness ?? 65) - 10)),
      events: [
        {
          id: uid('ev_moveout_homeless'),
          date: save.currentDate,
          title: 'Wyprowadzka bez mieszkania — status: BEZDOMNY',
          description:
            'Wyprowadziłeś się z domu rodzinnego bez własnej nieruchomości ani aktywnej umowy najmu. Jesteś na ulicy — wynajmij pokój/mieszkanie lub kup nieruchomość.',
          tone: 'negative' as const,
        },
        ...save.events,
      ].slice(0, 120),
    },
    message: 'Wyprowadziłeś się z domu rodzinnego bez własnego lokalu. Status mieszkaniowy: BEZDOMNY.',
  };
}

export function dismissHomelessWarning(save: SaveGame): SaveGame {
  const ah = getAdulthoodHousingState(save);
  if (!ah.homelessWarningPending) return save;
  return {
    ...save,
    adulthoodHousing: {
      ...ah,
      homelessWarningPending: false,
    },
  };
}

export function dismissKickedOutNotice(save: SaveGame): SaveGame {
  const ah = getAdulthoodHousingState(save);
  if (!ah.kickedOutNoticePending) return save;
  return {
    ...save,
    adulthoodHousing: {
      ...ah,
      kickedOutNoticePending: false,
    },
  };
}

export function canReturnToParents(save: SaveGame): {
  allowed: boolean;
  reason?: string;
  requiredTrust: number;
} {
  const ah = getAdulthoodHousingState(save);
  if (ah.livingStatus === 'parents') {
    return {
      allowed: false,
      reason: 'Obecnie już mieszkasz z rodzicami.',
      requiredTrust: PARENTS_RETURN_MIN_TRUST,
    };
  }
  const inPrison = Boolean(
    save.legal?.prisonSentence && save.legal.prisonSentence.remainingMinutes > 0
  );
  if (inPrison) {
    return {
      allowed: false,
      reason: 'Nie możesz wrócić do domu rodzinnego w trakcie odbywania kary więzienia.',
      requiredTrust: PARENTS_RETURN_MIN_TRUST,
    };
  }
  const minTrustNeeded = ah.kickedOutByParents ? PARENTS_RETURN_MIN_TRUST : 25;
  if ((save.trust ?? 50) < minTrustNeeded) {
    return {
      allowed: false,
      reason: ah.kickedOutByParents
        ? `Rodzice wyrzucili Cię z domu. Odbuduj zaufanie do min. ${PARENTS_RETURN_MIN_TRUST}% (obecnie ${Math.round(save.trust)}%), aby zgodzili się na Twój powrót.`
        : `Relacje rodzinne są zbyt napięte (wymagane min. ${minTrustNeeded}% zaufania).`,
      requiredTrust: minTrustNeeded,
    };
  }
  return { allowed: true, requiredTrust: minTrustNeeded };
}

export function returnToParentsHome(save: SaveGame): {
  ok: boolean;
  nextState: SaveGame;
  message: string;
} {
  const check = canReturnToParents(save);
  if (!check.allowed) {
    return {
      ok: false,
      nextState: save,
      message: check.reason || 'Rodzice nie zgadzają się obecnie na powrót.',
    };
  }

  const ah = getAdulthoodHousingState(save);
  const parentsAddr = resolveParentsAddressForSave(save);
  const parentsLayout = resolveParentsLayoutForSave(save);
  const nextAh: AdulthoodHousingState = {
    ...ah,
    livingStatus: 'parents',
    currentAddress: parentsAddr,
    homelessSinceDate: null,
    homelessWarningPending: false,
    kickedOutByParents: false,
    kickedOutReason: null,
    kickedOutNoticePending: false,
  };

  const hasOwnedCars = (save.ownedCars || []).some((c) => !c.confiscatedByPolice);

  return {
    ok: true,
    nextState: {
      ...save,
      housing: 'parents',
      adulthoodHousing: nextAh,
      playerLocation: {
        zone: 'zewnatrz',
        label: parentsAddr,
        x: parentsLayout.doorOutsidePos.x,
        y: parentsLayout.doorOutsidePos.y,
      },
      parkedVehiclePos: hasOwnedCars
        ? {
            x: parentsLayout.drivewaySpot.x,
            y: parentsLayout.drivewaySpot.y,
            angle: parentsLayout.drivewaySpot.angle,
            locationId: 'home',
          }
        : save.parkedVehiclePos,
      stress: Math.max(0, Math.round((save.stress || 0) - 10)),
      happiness: Math.min(100, Math.round((save.happiness ?? 65) + 8)),
      events: [
        {
          id: uid('ev_return_parents'),
          date: save.currentDate,
          title: 'Powrót do domu rodzinnego',
          description:
            'Rodzice przyjęli Cię z powrotem pod wspólny dach. Ponownie mieszkasz za darmo w swoim pokoju.',
          tone: 'positive' as const,
        },
        ...save.events,
      ].slice(0, 120),
    },
    message: 'Wróciłeś do domu rodzinnego! Ponownie mieszkasz z rodzicami za darmo.',
  };
}

/**
 * Checks whether an adult (>=18) living with parents should be automatically evicted by parents
 * due to bad family relations (trust < 20%) or a heavy criminal court conviction.
 */
export function evaluateParentsAutoEviction(
  save: SaveGame,
  heavyVerdictReason?: string
): {
  evicted: boolean;
  becameHomeless: boolean;
  nextState: SaveGame;
  headline?: string;
} {
  const age = getExactAge(save.birthDate, save.currentDate).years;
  if (age < 18) return { evicted: false, becameHomeless: false, nextState: save };

  const ah = getAdulthoodHousingState(save);
  if (ah.livingStatus !== 'parents') {
    return { evicted: false, becameHomeless: false, nextState: save };
  }

  const lowTrust = (save.trust ?? 50) < PARENTS_EVICTION_TRUST_THRESHOLD;
  const heavyPrison = Boolean(
    save.legal?.prisonSentence &&
      save.legal.prisonSentence.remainingMinutes > 0 &&
      save.legal.prisonSentence.totalMinutes >= 7 * 1440
  );

  if (!lowTrust && !heavyPrison && !heavyVerdictReason) {
    return { evicted: false, becameHomeless: false, nextState: save };
  }

  const reason =
    heavyVerdictReason ||
    (heavyPrison
      ? 'Ciężki wyrok sądowy i skazanie na karę pozbawienia wolności przekroczyły granice cierpliwości rodziców.'
      : `Relacje rodzinne uległy załamaniu (zaufanie spadło poniżej ${PARENTS_EVICTION_TRUST_THRESHOLD}%). Rodzice kazali Ci się natychmiast wyprowadzić.`);

  const available = getPlayerAvailableMoveOutProperties(save);
  const becameHomeless = available.length === 0;
  const target = available[0] || null;

  const re = save.realEstate || {
    propertyId: target ? target.propertyId : DEFAULT_PROPERTY_ID,
    mode: target && target.mode === 'owned' ? 'owned' : 'rent',
    ownedPropertyIds: target && target.mode === 'owned' ? [target.propertyId] : [],
    evictionWarnings: 0,
    extraGarageSlots: 0,
  };

  const nextAh: AdulthoodHousingState = {
    ...ah,
    livingStatus: target ? target.mode : 'homeless',
    adulthoodChoicePending: false,
    adulthoodChoiceCompleted: true,
    adulthoodChoiceDate: ah.adulthoodChoiceDate || save.currentDate,
    currentAddress: target ? target.address : HOMELESS_ADDRESS,
    activeRentalPropertyId: target && target.mode === 'rented' ? target.propertyId : ah.activeRentalPropertyId,
    homelessSinceDate: becameHomeless ? save.currentDate : null,
    homelessWarningPending: becameHomeless,
    kickedOutByParents: true,
    kickedOutDate: save.currentDate,
    kickedOutReason: reason,
    kickedOutNoticePending: true,
  };

  const headline = becameHomeless
    ? 'Rodzice wyrzucili Cię z domu! Nie masz mieszkania — status: BEZDOMNY.'
    : `Rodzice wyrzucili Cię z domu! Przeniesiono Cię do: ${target!.shortName}.`;

  const targetLayout = target ? getHomeLayoutForPropertyId(target.propertyId) : null;
  const hasOwnedCars = (save.ownedCars || []).some((c) => !c.confiscatedByPolice);

  const nextState: SaveGame = {
    ...save,
    housing: 'rent',
    realEstate: target
      ? {
          ...re,
          propertyId: target.propertyId,
          mode: target.mode === 'owned' ? 'owned' : 'rent',
        }
      : save.realEstate,
    adulthoodHousing: nextAh,
    playerLocation: targetLayout
      ? {
          zone: 'zewnatrz',
          label: target!.address,
          x: targetLayout.doorOutsidePos.x,
          y: targetLayout.doorOutsidePos.y,
        }
      : {
          zone: 'zewnatrz',
          label: 'Na ulicy (Bezdomny)',
          x: getParentsHomeWorldLayout(save).doorOutsidePos.x,
          y: getParentsHomeWorldLayout(save).doorOutsidePos.y,
        },
    parkedVehiclePos:
      targetLayout && hasOwnedCars
        ? {
            x: targetLayout.drivewaySpot.x,
            y: targetLayout.drivewaySpot.y,
            angle: targetLayout.drivewaySpot.angle,
            locationId: 'home',
          }
        : save.parkedVehiclePos,
    stress: Math.min(100, Math.round((save.stress || 0) + 18)),
    happiness: Math.max(0, Math.round((save.happiness ?? 65) - 18)),
    chatHistory: [
      ...save.chatHistory,
      {
        id: uid('msg_evict'),
        role: 'parent',
        senderName: 'Mama',
        text: `${save.playerName}, mamy dość. Jesteś już osobą pełnoletnią i musisz ponieść konsekwencje swoich czynów. ${reason} Spakowaliśmy Twoje rzeczy — od dziś radzisz sobie sam. Jeśli kiedyś się ogarniesz i odbudujesz nasze zaufanie, porozmawiamy.`,
        date: save.currentDate,
      },
    ],
    events: [
      {
        id: uid('ev_parents_kick'),
        date: save.currentDate,
        title: 'Rodzice wyrzucili Cię z domu!',
        description: `${reason} ${becameHomeless ? 'Nie masz własnej nieruchomości ani najmu — Twój status to BEZDOMNY.' : `Przeprowadzono Cię do: ${target!.address}.`}`,
        tone: 'negative' as const,
      },
      ...save.events,
    ].slice(0, 120),
  };

  return {
    evicted: true,
    becameHomeless,
    nextState,
    headline,
  };
}

export function buildHousingStateAfterRent(
  save: SaveGame,
  propertyId: PropertyId
): AdulthoodHousingState {
  const ah = getAdulthoodHousingState(save);
  return {
    ...ah,
    livingStatus: 'rented',
    adulthoodChoicePending: false,
    adulthoodChoiceCompleted:
      ah.adulthoodChoiceCompleted || getExactAge(save.birthDate, save.currentDate).years >= 18,
    currentAddress: getPropertyFormattedAddress(propertyId),
    activeRentalPropertyId: propertyId,
    homelessSinceDate: null,
    homelessWarningPending: false,
  };
}

export function buildHousingStateAfterBuy(
  save: SaveGame,
  propertyId: PropertyId
): AdulthoodHousingState {
  const ah = getAdulthoodHousingState(save);
  return {
    ...ah,
    livingStatus: 'owned',
    adulthoodChoicePending: false,
    adulthoodChoiceCompleted: true,
    currentAddress: getPropertyFormattedAddress(propertyId),
    homelessSinceDate: null,
    homelessWarningPending: false,
  };
}

export function buildHousingStateAfterRentalEviction(
  save: SaveGame,
  fallbackOwnedPropertyId: PropertyId | null
): AdulthoodHousingState {
  const ah = getAdulthoodHousingState(save);
  if (fallbackOwnedPropertyId) {
    return {
      ...ah,
      livingStatus: 'owned',
      currentAddress: getPropertyFormattedAddress(fallbackOwnedPropertyId),
      activeRentalPropertyId: null,
      homelessSinceDate: null,
      homelessWarningPending: false,
    };
  }
  return {
    ...ah,
    livingStatus: 'homeless',
    currentAddress: HOMELESS_ADDRESS,
    activeRentalPropertyId: null,
    homelessSinceDate: save.currentDate,
    homelessWarningPending: true,
  };
}
