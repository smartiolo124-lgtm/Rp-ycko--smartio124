import { OwnedCar } from './cars';
import { formatPLN } from './catalog';
import { retrieveCarFromDziuplaToDrive } from './carjackingSystem';
import { borrowFamilyCar } from './engine';
import { getParentsAvailableVehicles } from './familySystem';
import {
  getActiveHomeWorldLayout,
  isPointOnDrivableRoadOrLot,
  isVehiclePositionBlocked,
  MORD_PARKING_RECT,
  PARENTS_CAR_PARKING_SPOT,
  snapPointToNearestRoad,
  WORLD_PARKING_BAYS,
} from './liveWorld';
import { ParentsVehicleSpec, SaveGame } from './types';

export type MyVehicleCategory = 'purchased' | 'motorcycle' | 'family' | 'stolen';

export interface MyVehicleEntry {
  id: string;
  sourceKind: 'owned_car' | 'dziupla_car' | 'parents_garage';
  category: MyVehicleCategory;
  brand: string;
  modelName: string;
  year: number;
  plateNumber: string;
  paintHex: string;
  fuelPct: number;
  techPct: number;
  mileageKm: number;
  hp: number;
  valuePln: number;
  bodyTypeLabel: string;
  isSelectedActive: boolean;
  isInDziupla: boolean;
  isConfiscated: boolean;
  isRentedOut: boolean;
  isStolenByOther: boolean;
  isParentsGarageOnly: boolean;
  statusText: string;
  unavailableReason?: string;
  ownedCar?: OwnedCar;
  parentsSpec?: ParentsVehicleSpec;
}

export interface NearestParkingSpotResult {
  x: number;
  y: number;
  angle: number;
  label: string;
  distanceMeters: number;
}

interface ParkingCandidate {
  x: number;
  y: number;
  angle: number;
  label: string;
  isVipOnly?: boolean;
}

export function getPlayerReferenceCoords(state: SaveGame): { x: number; y: number } {
  const homeLayout = getActiveHomeWorldLayout(state);
  const loc = state.playerLocation;
  if (!loc) {
    return { x: homeLayout.doorOutsidePos.x, y: homeLayout.doorOutsidePos.y };
  }
  if (loc.zone === 'auto' && state.parkedVehiclePos) {
    return { x: state.parkedVehiclePos.x, y: state.parkedVehiclePos.y };
  }
  if (loc.zone === 'dom') {
    return { x: homeLayout.doorOutsidePos.x, y: homeLayout.doorOutsidePos.y };
  }
  if (typeof loc.x === 'number' && typeof loc.y === 'number') {
    return { x: loc.x, y: loc.y };
  }
  return { x: homeLayout.doorOutsidePos.x, y: homeLayout.doorOutsidePos.y };
}

export function findNearestParkingSpotForPlayer(state: SaveGame): NearestParkingSpotResult {
  const ref = getPlayerReferenceCoords(state);
  const homeLayout = getActiveHomeWorldLayout(state);
  const candidates: ParkingCandidate[] = [];

  for (const bay of WORLD_PARKING_BAYS) {
    const spotsCount = Math.max(1, bay.spots);
    const stepX = bay.w / spotsCount;
    const isCasinoBay = bay.id === 'bay_casino_vip';
    for (let i = 0; i < spotsCount; i++) {
      candidates.push({
        x: Math.round(bay.x + (i + 0.5) * stepX),
        y: Math.round(bay.y + bay.h * 0.44),
        angle: -Math.PI / 2,
        label: bay.label,
        isVipOnly: isCasinoBay,
      });
    }
  }

  // MORD maneuvering & customer parking lot
  for (let i = 0; i < 6; i++) {
    const stepX = MORD_PARKING_RECT.w / 6;
    candidates.push({
      x: Math.round(MORD_PARKING_RECT.x + (i + 0.5) * stepX),
      y: Math.round(MORD_PARKING_RECT.y + MORD_PARKING_RECT.h * 0.48),
      angle: -Math.PI / 2,
      label: 'P · MORD WORD',
    });
  }

  // Active home driveway (unless player is homeless)
  if (!state.adulthoodHousing || state.adulthoodHousing.livingStatus !== 'homeless') {
    candidates.push({
      x: Math.round(homeLayout.drivewaySpot.x),
      y: Math.round(homeLayout.drivewaySpot.y),
      angle: homeLayout.drivewaySpot.angle,
      label: `Podjazd · ${homeLayout.shortName}`,
    });
  }

  // Parents house parking spot
  candidates.push({
    x: Math.round(PARENTS_CAR_PARKING_SPOT.x),
    y: Math.round(PARENTS_CAR_PARKING_SPOT.y),
    angle: PARENTS_CAR_PARKING_SPOT.angle,
    label: 'Podjazd · Dom Rodzinny',
  });

  let best: ParkingCandidate = candidates[0];
  let bestDist = Infinity;

  for (const cand of candidates) {
    const rawDist = Math.hypot(cand.x - ref.x, cand.y - ref.y);
    // Slight preference away from Casino VIP-only slots unless directly outside Casino
    const weightedDist = cand.isVipOnly && rawDist > 260 ? rawDist + 240 : rawDist;
    if (weightedDist < bestDist) {
      bestDist = weightedDist;
      best = cand;
    }
  }

  const trueDistPx = Math.hypot(best.x - ref.x, best.y - ref.y);
  const distanceMeters = Math.max(1, Math.round(trueDistPx / 12));

  return {
    x: best.x,
    y: best.y,
    angle: best.angle,
    label: best.label,
    distanceMeters,
  };
}

export function findNearestSpotCloseToPlayer(state: SaveGame): NearestParkingSpotResult {
  const ref = getPlayerReferenceCoords(state);
  const snap = snapPointToNearestRoad(ref.x, ref.y);
  const defaultAngle = snap.carParkSpot.angle;
  const radii = [56, 74, 94, 118, 148, 184];
  const angleSteps = 12;

  // 1. Closest unblocked drivable road/lot spot right beside the player
  for (const r of radii) {
    for (let i = 0; i < angleSteps; i++) {
      const theta = (i * Math.PI * 2) / angleSteps;
      const cx = Math.round(ref.x + Math.cos(theta) * r);
      const cy = Math.round(ref.y + Math.sin(theta) * r);
      if (isPointOnDrivableRoadOrLot(cx, cy, 20) && !isVehiclePositionBlocked(cx, cy, 22)) {
        return {
          x: cx,
          y: cy,
          angle: defaultAngle,
          label: 'Blisko Ciebie',
          distanceMeters: Math.max(2, Math.round(r / 12)),
        };
      }
    }
  }

  // 2. Closest unblocked exterior spot right beside the player (e.g. park, yard, sidewalk edge)
  for (const r of radii) {
    for (let i = 0; i < angleSteps; i++) {
      const theta = (i * Math.PI * 2) / angleSteps;
      const cx = Math.round(ref.x + Math.cos(theta) * r);
      const cy = Math.round(ref.y + Math.sin(theta) * r);
      if (!isVehiclePositionBlocked(cx, cy, 22)) {
        return {
          x: cx,
          y: cy,
          angle: defaultAngle,
          label: 'Blisko Ciebie',
          distanceMeters: Math.max(2, Math.round(r / 12)),
        };
      }
    }
  }

  // 3. Closest road curb snap if player is wedged inside dense obstacles
  const snapSpot = snap.carParkSpot;
  if (!isVehiclePositionBlocked(snapSpot.x, snapSpot.y, 20)) {
    const distPx = Math.hypot(snapSpot.x - ref.x, snapSpot.y - ref.y);
    return {
      x: Math.round(snapSpot.x),
      y: Math.round(snapSpot.y),
      angle: snapSpot.angle,
      label: `Blisko Ciebie (${snap.label})`,
      distanceMeters: Math.max(2, Math.round(distPx / 12)),
    };
  }

  return findNearestParkingSpotForPlayer(state);
}

function getBodyTypeLabel(car: OwnedCar): string {
  if (car.motoSpec) return 'Motocykl';
  if (car.isTruckCatC || car.config.isTruckCatC) return 'Ciężarówka';
  if (car.isDeliveryVan) return 'Dostawczy';
  const body = (car.config.bodyType || '').toLowerCase();
  if (body.includes('suv')) return 'SUV';
  if (body.includes('kombi') || body.includes('wagon')) return 'Kombi';
  if (body.includes('coupe') || body.includes('sport') || body.includes('cabrio')) return 'Sport / Coupé';
  if (body.includes('hatch')) return 'Hatchback';
  return 'Sedan / Osobowy';
}

export function buildUnifiedMyVehiclesList(state: SaveGame): MyVehicleEntry[] {
  const entries: MyVehicleEntry[] = [];
  const seenIds = new Set<string>();
  const ownedCars = state.ownedCars || [];

  const activeSelectedId =
    state.selectedCarId &&
    ownedCars.some(
      (c) =>
        c.id === state.selectedCarId &&
        !c.confiscatedByPolice &&
        c.vehicleStatus !== 'skradziony' &&
        c.activeP2PRental?.status !== 'active'
    )
      ? state.selectedCarId
      : ownedCars.find(
          (c) =>
            !c.confiscatedByPolice &&
            c.vehicleStatus !== 'skradziony' &&
            c.activeP2PRental?.status !== 'active'
        )?.id ?? null;

  for (const car of ownedCars) {
    seenIds.add(car.id);
    const isConfiscated = Boolean(car.confiscatedByPolice);
    const isStolenByOther = car.vehicleStatus === 'skradziony';
    const isRentedOut = car.activeP2PRental?.status === 'active';
    const isSelectedActive = car.id === activeSelectedId;

    const category: MyVehicleCategory = car.motoSpec
      ? 'motorcycle'
      : car.isFamilyLoaner
        ? 'family'
        : car.isStolenUnregistered
          ? 'stolen'
          : 'purchased';

    let statusText = 'Gotowy do jazdy';
    let unavailableReason: string | undefined;

    if (isConfiscated) {
      statusText = 'Skonfiskowany przez policję';
      unavailableReason = 'Pojazd został skonfiskowany przez policję i nie może pojawić się na parkingu.';
    } else if (isStolenByOther) {
      statusText = 'Skradziony (zgłoszony)';
      unavailableReason = 'Pojazd został Ci skradziony — sprawdź sprawę w mObywatel lub na policji.';
    } else if (isRentedOut) {
      statusText = 'Wynajęty w AutoShare';
      unavailableReason = 'Pojazd jest aktualnie wynajmowany innemu kierowcy.';
    } else if (isSelectedActive) {
      statusText = state.parkedVehiclePos ? 'Aktywny · zaparkowany na mapie' : 'Aktywny · gotowy';
    } else if (category === 'family') {
      statusText = `Pożyczony (${car.familyLoanerLender || 'Rodzice'})`;
    } else if (category === 'stolen') {
      statusText = 'Przejęty · niezarejestrowany';
    }

    entries.push({
      id: car.id,
      sourceKind: 'owned_car',
      category,
      brand: car.config.brand,
      modelName: car.config.modelName,
      year: car.year,
      plateNumber: car.plateNumber,
      paintHex: car.config.paintHex || '#334155',
      fuelPct: Math.round(car.fuelPct ?? 100),
      techPct: Math.round(car.techPct ?? 100),
      mileageKm: Math.round(car.mileageKm ?? 0),
      hp: Math.round(car.config.hp ?? 110),
      valuePln: Math.round(car.currentValue ?? car.purchasePrice ?? 0),
      bodyTypeLabel: getBodyTypeLabel(car),
      isSelectedActive,
      isInDziupla: false,
      isConfiscated,
      isRentedOut,
      isStolenByOther,
      isParentsGarageOnly: false,
      statusText,
      unavailableReason,
      ownedCar: car,
    });
  }

  // Hijacked vehicles stored inside Dziupla
  const dziuplaCars = state.hideout?.storedCars || [];
  for (const car of dziuplaCars) {
    if (seenIds.has(car.id)) continue;
    seenIds.add(car.id);
    const category: MyVehicleCategory = car.motoSpec ? 'motorcycle' : 'stolen';
    entries.push({
      id: car.id,
      sourceKind: 'dziupla_car',
      category,
      brand: car.config.brand,
      modelName: car.config.modelName,
      year: car.year,
      plateNumber: car.plateNumber,
      paintHex: car.config.paintHex || '#334155',
      fuelPct: Math.round(car.fuelPct ?? 80),
      techPct: Math.round(car.techPct ?? 90),
      mileageKm: Math.round(car.mileageKm ?? 0),
      hp: Math.round(car.config.hp ?? 110),
      valuePln: Math.round(car.currentValue ?? car.purchasePrice ?? 0),
      bodyTypeLabel: getBodyTypeLabel(car),
      isSelectedActive: false,
      isInDziupla: true,
      isConfiscated: false,
      isRentedOut: false,
      isStolenByOther: false,
      isParentsGarageOnly: false,
      statusText: 'W Dziupli · gotowy do wyprowadzenia',
      ownedCar: car,
    });
  }

  // Family cars waiting in parents' garage (not currently borrowed)
  const parentsFleet = getParentsAvailableVehicles(state).filter(
    (v) => v && v.hasCar && v.vehicleStatus !== 'skradziony'
  );
  for (const pv of parentsFleet) {
    const pvId = pv.vehicleId || `parents_veh_${pv.id}`;
    const alreadyOwned =
      seenIds.has(pvId) ||
      ownedCars.some((c) => c.parentsVehicleId === pvId || c.id === pvId);
    if (alreadyOwned) continue;
    seenIds.add(pvId);

    const ownerTag =
      pv.primaryOwnerRole === 'mama'
        ? 'Mama'
        : pv.primaryOwnerRole === 'tata'
          ? 'Tata'
          : 'Rodzice';

    entries.push({
      id: pvId,
      sourceKind: 'parents_garage',
      category: 'family',
      brand: pv.brand,
      modelName: pv.modelName,
      year: pv.year,
      plateNumber: pv.plateNumber || 'PO RODZ1',
      paintHex: pv.paintHex || '#475569',
      fuelPct: Math.round(pv.fuelPct ?? 75),
      techPct: Math.round(pv.techPct ?? 92),
      mileageKm: Math.round(pv.mileageKm ?? 95000),
      hp: Math.round(pv.hp ?? 125),
      valuePln: Math.round(pv.estimatedValuePln ?? 35000),
      bodyTypeLabel:
        pv.carClass === 'suv' || pv.carClass === 'boxy_suv'
          ? 'SUV'
          : pv.carClass === 'coupe' || pv.carClass === 'supercar'
            ? 'Sport / Coupé'
            : pv.carClass === 'hatchback'
              ? 'Hatchback'
              : 'Auto rodzinne',
      isSelectedActive: false,
      isInDziupla: false,
      isConfiscated: false,
      isRentedOut: false,
      isStolenByOther: false,
      isParentsGarageOnly: true,
      statusText: `Garaż domowy (${ownerTag})`,
      parentsSpec: pv,
    });
  }

  return entries;
}

export function summonVehicleToNearestParking(
  state: SaveGame,
  entry: MyVehicleEntry
): {
  ok: boolean;
  nextState: SaveGame;
  spot?: NearestParkingSpotResult;
  message?: string;
  error?: string;
} {
  if (entry.unavailableReason) {
    return {
      ok: false,
      nextState: state,
      error: entry.unavailableReason,
    };
  }

  const spot = findNearestSpotCloseToPlayer(state);

  // If player is currently sitting inside another vehicle, step out smoothly near the old spot
  const safePlayerLocation =
    state.playerLocation?.zone === 'auto'
      ? {
          zone: 'zewnatrz' as const,
          x: Math.round((state.parkedVehiclePos?.x ?? spot.x) - 38),
          y: Math.round(state.parkedVehiclePos?.y ?? spot.y),
        }
      : state.playerLocation;

  if (entry.sourceKind === 'dziupla_car') {
    const retrieved = retrieveCarFromDziuplaToDrive(state, entry.id);
    if (retrieved.error) {
      return { ok: false, nextState: state, error: retrieved.error };
    }
    const updatedCars = (retrieved.nextState.ownedCars || []).map((c) =>
      c.id === entry.id ? { ...c, parkedAtZoneLabel: spot.label } : c
    );
    return {
      ok: true,
      spot,
      nextState: {
        ...retrieved.nextState,
        ownedCars: updatedCars,
        selectedCarId: entry.id,
        activeDrive: null,
        playerLocation: safePlayerLocation,
        parkedVehiclePos: {
          x: spot.x,
          y: spot.y,
          angle: spot.angle,
        },
      },
      message: `${entry.brand} ${entry.modelName} [${entry.plateNumber}] pojawił się blisko Ciebie (~${spot.distanceMeters} m).`,
    };
  }

  if (entry.sourceKind === 'parents_garage' && entry.parentsSpec) {
    const lender: 'Mama' | 'Tata' | 'Rodzice' =
      entry.parentsSpec.primaryOwnerRole === 'mama'
        ? 'Mama'
        : entry.parentsSpec.primaryOwnerRole === 'tata'
          ? 'Tata'
          : 'Rodzice';
    const borrowed = borrowFamilyCar(state, lender, entry.id, 2);
    if (!borrowed.ok) {
      return {
        ok: false,
        nextState: state,
        error: borrowed.feedback,
      };
    }
    const spawnedId = borrowed.vehicleId || entry.id;
    const updatedCars = (borrowed.nextState.ownedCars || []).map((c) =>
      c.id === spawnedId ? { ...c, parkedAtZoneLabel: spot.label } : c
    );
    return {
      ok: true,
      spot,
      nextState: {
        ...borrowed.nextState,
        ownedCars: updatedCars,
        selectedCarId: spawnedId,
        activeDrive: null,
        playerLocation: safePlayerLocation,
        parkedVehiclePos: {
          x: spot.x,
          y: spot.y,
          angle: spot.angle,
        },
      },
      message: `Pożyczono i podstawiono ${entry.brand} ${entry.modelName} (${formatPLN(entry.valuePln)}) blisko Ciebie (~${spot.distanceMeters} m).`,
    };
  }

  // Standard owned car (purchased, motorcycle, active family loaner, active hijacked car)
  const updatedCars = (state.ownedCars || []).map((c) =>
    c.id === entry.id ? { ...c, parkedAtZoneLabel: spot.label } : c
  );

  return {
    ok: true,
    spot,
    nextState: {
      ...state,
      ownedCars: updatedCars,
      selectedCarId: entry.id,
      activeDrive: null,
      playerLocation: safePlayerLocation,
      parkedVehiclePos: {
        x: spot.x,
        y: spot.y,
        angle: spot.angle,
      },
    },
    message: `${entry.brand} ${entry.modelName} [${entry.plateNumber}] pojawił się blisko Ciebie (~${spot.distanceMeters} m).`,
  };
}
