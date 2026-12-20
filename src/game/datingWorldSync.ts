import {
  ensureDatingPortalState,
  getDatingCatalog,
  getNpcCurrentScheduleSlot,
  getPartnerRoleLabel,
  getPrimaryPartnerMatch,
  getRelationshipStageLabel,
} from './datingPortal';
import type { DatingChildRecord } from './datingTypes';
import type { HomeWorldLayout, LivePedestrianNpc } from './liveWorld';
import { MC_DX, MC_DY } from './liveWorld';
import type { SaveGame } from './types';

export interface LiveHomePartnerDrawable {
  profileId: string;
  name: string;
  roleLabel?: string;
  isResident?: boolean;
  isMarried?: boolean;
  pregnancyWeek?: number | null;
  shirtHex: string;
  headHex: string;
  hairHex: string;
  x: number;
  y: number;
  activityLabel: string;
}

export interface LiveFamilyChildDrawable {
  id: string;
  name: string;
  gender: 'boy' | 'girl';
  ageYears: number;
  ageMonths: number;
  ageLabel: string;
  moodEmoji: string;
  happiness: number;
  hunger: number;
  shirtHex: string;
  headHex: string;
  hairHex: string;
  accentHex: string;
  mode: 'crib' | 'stroller' | 'home_play' | 'walk';
  x: number;
  y: number;
  phase: number;
}

const ZONE_COORDS: Record<'park' | 'cafe' | 'marina' | 'club' | 'downtown', { x: number; y: number }> = {
  park: { x: MC_DX + 3110, y: MC_DY + 265 },
  cafe: { x: MC_DX + 1290, y: MC_DY + 1220 },
  marina: { x: MC_DX + 3890, y: MC_DY + 712 },
  club: { x: MC_DX + 2495, y: MC_DY + 675 },
  downtown: { x: MC_DX + 1860, y: MC_DY + 545 },
};

const BOY_OUTFITS = ['#3b82f6', '#0ea5e9', '#10b981', '#6366f1', '#14b8a6'];
const GIRL_OUTFITS = ['#ec4899', '#f43f5e', '#a855f7', '#fb7185', '#f59e0b'];
const CHILD_HAIR = ['#3b2416', '#5c3a21', '#261a12', '#8a5a32', '#1f2937'];
const CHILD_SKIN = ['#f3cfb3', '#ecc09f', '#f6d8c0', '#e3b08e'];

function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatChildShortAge(child: DatingChildRecord): string {
  if (child.ageYears < 1) {
    const m = Math.max(1, child.ageMonths || 1);
    return `${m} mies.`;
  }
  if (child.ageYears === 1) return '1 rok';
  if (child.ageYears >= 2 && child.ageYears <= 4) return `${child.ageYears} lata`;
  return `${child.ageYears} lat`;
}

function getChildMoodEmoji(child: DatingChildRecord): string {
  if (child.hunger < 30) return '🍼';
  if (child.health < 45) return '🤒';
  if (child.happiness >= 75) return '😄';
  if (child.happiness >= 45) return '🙂';
  return '😢';
}

function getChildPalette(child: DatingChildRecord) {
  const h = hashId(child.id);
  const shirtHex =
    child.gender === 'girl'
      ? GIRL_OUTFITS[h % GIRL_OUTFITS.length]
      : BOY_OUTFITS[h % BOY_OUTFITS.length];
  const headHex = CHILD_SKIN[(h >> 3) % CHILD_SKIN.length];
  const hairHex = CHILD_HAIR[(h >> 6) % CHILD_HAIR.length];
  const accentHex = child.gender === 'girl' ? '#f9a8d4' : '#7dd3fc';
  return { shirtHex, headHex, hairHex, accentHex };
}

export function syncDatingWorldNpcs(
  existingPeds: LivePedestrianNpc[],
  save: SaveGame,
  playerPos?: { x: number; y: number }
): LivePedestrianNpc[] {
  const dp = ensureDatingPortalState(save);
  const nonDating = existingPeds.filter((p) => !p.isDatingNpc);
  const activeComp = dp.activeCompanion?.active ? dp.activeCompanion : null;
  if (!dp.playerProfile.isActive && !activeComp) return nonDating;

  const catalog = getDatingCatalog(dp.extraSeed);
  const prioritizedIds = Array.from(
    new Set([
      ...(activeComp ? [activeComp.profileId] : []),
      ...dp.matches.filter((m) => !m.blocked && m.stage !== 'broken_up').map((m) => m.profileId),
      ...dp.likedIds.slice(0, 2),
      'npc_zuzia_warm',
      'npc_maya_sport',
      'npc_kacper_casual',
    ])
  ).slice(0, 6);

  const existingById = new Map(
    existingPeds
      .filter((p) => p.isDatingNpc && p.datingProfileId)
      .map((p) => [p.datingProfileId!, p])
  );

  const datingPeds: LivePedestrianNpc[] = [];
  prioritizedIds.forEach((profileId, idx) => {
    const profile = catalog.find((c) => c.id === profileId);
    if (!profile) return;
    const match = dp.matches.find((m) => m.profileId === profileId);
    if (match?.blocked) return;
    // Skip rendering on sidewalk if currently inside player's home visit
    if (dp.activeHomeVisit?.active && dp.activeHomeVisit.profileId === profileId) return;

    const isCompanion = Boolean(activeComp && activeComp.profileId === profileId);
    const isCompanionInCar = Boolean(isCompanion && activeComp?.inVehicle);
    const prev = existingById.get(profileId);
    const slot = getNpcCurrentScheduleSlot(profile, save.currentTimeMinutes);
    const basePos = ZONE_COORDS[profile.mapHangoutZone] || ZONE_COORDS.downtown;
    const offsetX = ((idx % 3) - 1) * 42;
    const offsetY = Math.floor(idx / 3) * 28;
    const stageStr = match ? getRelationshipStageLabel(match.stage) : 'Blisko.pl';
    const roleLabel = getPartnerRoleLabel(profile, match?.stage);
    const pregTag =
      dp.pregnancy?.active && dp.pregnancy.parentProfileId === profileId
        ? ` · 🤰 ${dp.pregnancy.week}t`
        : '';
    const displayName = isCompanion
      ? `${roleLabel}: ${profile.name}${pregTag} ${
          isCompanionInCar
            ? '🚗❤️'
            : activeComp?.mode === 'holding_hands'
              ? '🤝❤️'
              : activeComp?.mode === 'hugging'
                ? '🤗❤️'
                : '❤️'
        }`
      : `${profile.name}${pregTag} ❤️`;

    const resolvedCompanionMode = isCompanion
      ? isCompanionInCar
        ? 'in_car'
        : activeComp?.mode
      : undefined;

    const spawnX =
      isCompanion && playerPos
        ? isCompanionInCar
          ? playerPos.x
          : playerPos.x + (activeComp?.mode === 'holding_hands' ? 22 : activeComp?.mode === 'hugging' ? 14 : 32)
        : basePos.x + offsetX;
    const spawnY = isCompanion && playerPos ? playerPos.y : basePos.y + offsetY;

    datingPeds.push(
      prev
        ? {
            ...prev,
            x: isCompanionInCar && playerPos
              ? playerPos.x
              : isCompanion && playerPos && Math.hypot(prev.x - playerPos.x, prev.y - playerPos.y) > 220
                ? spawnX
                : prev.x,
            y: isCompanionInCar && playerPos
              ? playerPos.y
              : isCompanion && playerPos && Math.hypot(prev.x - playerPos.x, prev.y - playerPos.y) > 220
                ? spawnY
                : prev.y,
            name: displayName,
            subtitle: isCompanion
              ? isCompanionInCar
                ? `${stageStr} · W pojeździe`
                : `${stageStr} · Razem`
              : `${stageStr} · ${slot.activity}`,
            isActiveCompanion: isCompanion,
            companionMode: resolvedCompanionMode,
            currentSpeech: isCompanion && activeComp?.lastReactionText ? activeComp.lastReactionText : prev.currentSpeech,
            speechLines: [
              `„${profile.lifeEventsPool[0]}”`,
              match
                ? `„Hej! Miło Cię spotkać na mieście poza Blisko.pl.”`
                : `„Może kiedyś zgadamy się na Blisko.pl na kawę?”`,
            ],
          }
        : {
            id: `dating_ped_${profile.id}`,
            kind: 'citizen',
            archetypeId: 'citizen',
            name: displayName,
            subtitle: isCompanion
              ? isCompanionInCar
                ? `${stageStr} · W pojeździe`
                : `${stageStr} · Razem`
              : `${stageStr} · ${slot.activity}`,
            x: spawnX,
            y: spawnY,
            baseY: spawnY,
            direction: idx % 2 === 0 ? 1 : -1,
            speedPxPerSec: 16,
            shirtHex: profile.avatarPalette.outfit,
            headHex: profile.avatarPalette.skin,
            accentHex: profile.avatarPalette.accent,
            speechLines: [
              `„${profile.lifeEventsPool[0]}”`,
              match
                ? `„Hej! Właśnie jestem na mieście — pogadamy czy skoczymy na przejażdżkę?”`
                : `„Cześć! Widzieliśmy się na Blisko.pl?”`,
            ],
            currentSpeech: isCompanion ? activeComp?.lastReactionText || null : null,
            speechTimerSec: 0,
            erraticPhase: idx * 0.7,
            interacted: false,
            isDatingNpc: true,
            datingProfileId: profile.id,
            isActiveCompanion: isCompanion,
            companionMode: resolvedCompanionMode,
          }
    );
  });

  return [...nonDating, ...datingPeds];
}

export function getHomeVisitNpcRenderPos(
  save: SaveGame,
  layout: HomeWorldLayout
): LiveHomePartnerDrawable | null {
  const dp = save.datingPortal;
  if (!dp) return null;

  const visit = dp.activeHomeVisit;
  if (visit && visit.active) {
    const profile = getDatingProfileByIdFallback(visit.profileId, dp.extraSeed ?? 0);
    if (!profile) return null;
    const match = dp.matches?.find((m) => m.profileId === profile.id);
    const pregWeek =
      dp.pregnancy?.active && dp.pregnancy.parentProfileId === profile.id
        ? dp.pregnancy.week
        : null;

    let x = layout.sofaRect.x + layout.sofaRect.w * 0.65;
    let y = layout.sofaRect.y + layout.sofaRect.h * 0.55;
    if (visit.currentRoom === 'kuchnia') {
      x = layout.kitchenBottomRect.x + layout.kitchenBottomRect.w * 0.5;
      y = layout.kitchenBottomRect.y - 26;
    } else if (visit.currentRoom === 'sypialnia') {
      x = layout.bedRect.x + layout.bedRect.w * 0.6;
      y = layout.bedRect.y + layout.bedRect.h * 0.5;
    }

    return {
      profileId: profile.id,
      name: profile.name,
      roleLabel: getPartnerRoleLabel(profile, match?.stage),
      isResident: match?.stage === 'cohabiting' || match?.stage === 'married',
      isMarried: match?.stage === 'married',
      pregnancyWeek: pregWeek,
      shirtHex: profile.avatarPalette.outfit,
      headHex: profile.avatarPalette.skin,
      hairHex: profile.avatarPalette.hair,
      x,
      y,
      activityLabel: visit.currentActivityLabel,
    };
  }

  // Resident partner living permanently in the shared home (cohabiting or married)
  const primaryMatch = getPrimaryPartnerMatch(dp);
  if (!primaryMatch || (primaryMatch.stage !== 'cohabiting' && primaryMatch.stage !== 'married')) {
    return null;
  }
  const profile = getDatingProfileByIdFallback(primaryMatch.profileId, dp.extraSeed ?? 0);
  if (!profile) return null;

  const mins = save.currentTimeMinutes ?? 480;
  const hour = Math.floor(mins / 60);
  const pregWeek =
    dp.pregnancy?.active && dp.pregnancy.parentProfileId === profile.id
      ? dp.pregnancy.week
      : null;

  let x = layout.sofaRect.x + layout.sofaRect.w * 0.68;
  let y = layout.sofaRect.y + layout.sofaRect.h * 0.52;
  let activityLabel = 'W domu · Odpoczywa';

  if (hour >= 6 && hour < 10) {
    x = layout.kitchenBottomRect.x + layout.kitchenBottomRect.w * 0.45;
    y = layout.kitchenBottomRect.y - 24;
    activityLabel = 'Śniadanie w kuchni';
  } else if (hour >= 17 && hour < 20) {
    x = layout.kitchenBottomRect.x + layout.kitchenBottomRect.w * 0.55;
    y = layout.kitchenBottomRect.y - 24;
    activityLabel = 'Kolacja w kuchni';
  } else if (hour >= 20 && hour < 23) {
    x = layout.sofaRect.x + layout.sofaRect.w * 0.7;
    y = layout.sofaRect.y + layout.sofaRect.h * 0.55;
    activityLabel = 'Wieczór w salonie';
  } else if (hour >= 23 || hour < 6) {
    x = layout.bedRect.x + layout.bedRect.w * 0.66;
    y = layout.bedRect.y + layout.bedRect.h * 0.48;
    activityLabel = 'Śpi w sypialni';
  }

  return {
    profileId: profile.id,
    name: profile.name,
    roleLabel: getPartnerRoleLabel(profile, primaryMatch.stage),
    isResident: true,
    isMarried: primaryMatch.stage === 'married',
    pregnancyWeek: pregWeek,
    shirtHex: profile.avatarPalette.outfit,
    headHex: profile.avatarPalette.skin,
    hairHex: profile.avatarPalette.hair,
    x,
    y,
    activityLabel,
  };
}

export function getHomeChildrenRenderList(
  save: SaveGame,
  layout: HomeWorldLayout
): LiveFamilyChildDrawable[] {
  const children = save.datingPortal?.children;
  if (!Array.isArray(children) || children.length === 0) return [];

  const mins = save.currentTimeMinutes ?? 480;
  const hour = Math.floor(mins / 60);
  const isNight = hour >= 22 || hour < 7;

  return children.map((child, idx) => {
    const pal = getChildPalette(child);
    const isBaby = child.ageYears < 1;

    let x: number;
    let y: number;
    let mode: LiveFamilyChildDrawable['mode'] = isBaby ? 'crib' : 'home_play';

    if (isBaby) {
      // Crib next to the bed at night, or beside the sofa in the living room by day
      if (isNight) {
        x = Math.min(layout.bounds.x + layout.bounds.w - 38, layout.bedRect.x + layout.bedRect.w + 26 + idx * 32);
        y = layout.bedRect.y + 22;
      } else {
        x = Math.max(layout.bounds.x + 38, layout.sofaRect.x - 28 - idx * 30);
        y = layout.sofaRect.y + layout.sofaRect.h * 0.52;
      }
    } else {
      // Older kids play in the living room near the coffee table / rug
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      if (isNight) {
        x = layout.bedRect.x - 28 - col * 24;
        y = layout.bedRect.y + 26 + row * 28;
      } else {
        x = layout.coffeeTableRect.x + layout.coffeeTableRect.w * 0.5 + (col - 1) * 32;
        y = layout.coffeeTableRect.y + layout.coffeeTableRect.h + 26 + row * 28;
      }
    }

    return {
      id: child.id,
      name: child.name,
      gender: child.gender,
      ageYears: child.ageYears,
      ageMonths: child.ageMonths,
      ageLabel: formatChildShortAge(child),
      moodEmoji: getChildMoodEmoji(child),
      happiness: child.happiness,
      hunger: child.hunger,
      shirtHex: pal.shirtHex,
      headHex: pal.headHex,
      hairHex: pal.hairHex,
      accentHex: pal.accentHex,
      mode,
      x,
      y,
      phase: idx * 1.15,
    };
  });
}

export function getWalkChildrenRenderList(
  save: SaveGame,
  playerPos: { x: number; y: number },
  companionPos: { x: number; y: number } | null
): LiveFamilyChildDrawable[] {
  const children = save.datingPortal?.children;
  if (!Array.isArray(children) || children.length === 0) return [];

  const anchorX = companionPos ? (playerPos.x + companionPos.x) * 0.5 : playerPos.x;
  const anchorY = companionPos ? (playerPos.y + companionPos.y) * 0.5 : playerPos.y;

  return children.map((child, idx) => {
    const pal = getChildPalette(child);
    const isBaby = child.ageYears < 1;

    // Position stroller in front/beside parents, older kids walking neatly beside/slightly behind
    let x: number;
    let y: number;
    if (isBaby) {
      x = anchorX - 24 - idx * 28;
      y = anchorY + 12;
    } else {
      const side = idx % 2 === 0 ? -1 : 1;
      const rank = Math.floor(idx / 2);
      x = anchorX + side * (28 + rank * 22);
      y = anchorY + 18 + rank * 18;
    }

    return {
      id: child.id,
      name: child.name,
      gender: child.gender,
      ageYears: child.ageYears,
      ageMonths: child.ageMonths,
      ageLabel: formatChildShortAge(child),
      moodEmoji: getChildMoodEmoji(child),
      happiness: child.happiness,
      hunger: child.hunger,
      shirtHex: pal.shirtHex,
      headHex: pal.headHex,
      hairHex: pal.hairHex,
      accentHex: pal.accentHex,
      mode: isBaby ? 'stroller' : 'walk',
      x,
      y,
      phase: idx * 0.9,
    };
  });
}

function getDatingProfileByIdFallback(profileId: string, extraSeed: number) {
  return getDatingCatalog(extraSeed).find((p) => p.id === profileId);
}
