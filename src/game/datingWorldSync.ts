import {
  ensureDatingPortalState,
  getDatingCatalog,
  getNpcCurrentScheduleSlot,
  getRelationshipStageLabel,
} from './datingPortal';
import type { HomeWorldLayout, LivePedestrianNpc } from './liveWorld';
import { MC_DX, MC_DY } from './liveWorld';
import type { SaveGame } from './types';

const ZONE_COORDS: Record<'park' | 'cafe' | 'marina' | 'club' | 'downtown', { x: number; y: number }> = {
  park: { x: MC_DX + 3110, y: MC_DY + 265 },
  cafe: { x: MC_DX + 1290, y: MC_DY + 1220 },
  marina: { x: MC_DX + 3890, y: MC_DY + 712 },
  club: { x: MC_DX + 2495, y: MC_DY + 675 },
  downtown: { x: MC_DX + 1860, y: MC_DY + 545 },
};

export function syncDatingWorldNpcs(
  existingPeds: LivePedestrianNpc[],
  save: SaveGame
): LivePedestrianNpc[] {
  const dp = ensureDatingPortalState(save);
  const nonDating = existingPeds.filter((p) => !p.isDatingNpc);
  if (!dp.playerProfile.isActive) return nonDating;

  const catalog = getDatingCatalog(dp.extraSeed);
  const prioritizedIds = Array.from(
    new Set([
      ...dp.matches.filter((m) => !m.blocked && m.stage !== 'broken_up').map((m) => m.profileId),
      ...dp.likedIds.slice(0, 2),
      'npc_zuzia_warm',
      'npc_maya_sport',
      'npc_kacper_casual',
    ])
  ).slice(0, 5);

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

    const prev = existingById.get(profileId);
    const slot = getNpcCurrentScheduleSlot(profile, save.currentTimeMinutes);
    const basePos = ZONE_COORDS[profile.mapHangoutZone] || ZONE_COORDS.downtown;
    const offsetX = ((idx % 3) - 1) * 42;
    const offsetY = Math.floor(idx / 3) * 28;
    const stageStr = match ? getRelationshipStageLabel(match.stage) : 'Blisko.pl';

    datingPeds.push(
      prev
        ? {
            ...prev,
            name: `${profile.name} ❤️`,
            subtitle: `${stageStr} · ${slot.activity}`,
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
            name: `${profile.name} ❤️`,
            subtitle: `${stageStr} · ${slot.activity}`,
            x: basePos.x + offsetX,
            y: basePos.y + offsetY,
            baseY: basePos.y + offsetY,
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
            currentSpeech: null,
            speechTimerSec: 0,
            erraticPhase: idx * 0.7,
            interacted: false,
            isDatingNpc: true,
            datingProfileId: profile.id,
          }
    );
  });

  return [...nonDating, ...datingPeds];
}

export function getHomeVisitNpcRenderPos(
  save: SaveGame,
  layout: HomeWorldLayout
): {
  profileId: string;
  name: string;
  shirtHex: string;
  headHex: string;
  hairHex: string;
  x: number;
  y: number;
  activityLabel: string;
} | null {
  const visit = save.datingPortal?.activeHomeVisit;
  if (!visit || !visit.active) return null;
  const profile = getDatingProfileByIdFallback(visit.profileId, save.datingPortal?.extraSeed ?? 0);
  if (!profile) return null;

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
    shirtHex: profile.avatarPalette.outfit,
    headHex: profile.avatarPalette.skin,
    hairHex: profile.avatarPalette.hair,
    x,
    y,
    activityLabel: visit.currentActivityLabel,
  };
}

function getDatingProfileByIdFallback(profileId: string, extraSeed: number) {
  return getDatingCatalog(extraSeed).find((p) => p.id === profileId);
}
