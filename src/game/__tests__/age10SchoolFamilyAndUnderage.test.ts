import { describe, expect, it } from 'vitest';
import {
  DEFAULT_START_PREFERENCES,
  getDefaultParentsVehicleForWealth,
  getExactAge,
} from '../catalog';
import {
  advanceDays,
  askParentsToBuyItem,
  createNewSaveGame,
  getOwnedPhonesList,
  interactWithSchoolPeer,
  meetNewSchoolPeer,
  prepareFamilyCarRide,
} from '../engine';
import {
  getEligibleFamilyRideDrivers,
  getParentsAvailableVehicles,
} from '../familySystem';
import { getNormalizedSchoolSocial } from '../school';
import type { FamilySiblingSpec, SaveGame } from '../types';

describe('Age 10 Start, School Social & Dating, Family Car Rides, and Underage Parent Purchases', () => {
  it('starts a new default profile at age 10 in 4th grade Primary School and graduates after 8th grade', () => {
    const save = createNewSaveGame(1, 'Kacper Nowak');
    const exact = getExactAge(save.birthDate, save.currentDate);
    expect(exact.years).toBe(10);
    expect(save.schoolTypeId).toBe('primary');
    expect(save.schoolYear).toBe(4);
    expect(save.inSchool).toBe(true);
    expect(save.hasCompletedPrimarySchool).toBe(false);
    expect(save.schoolEnrollmentPending).toBe(false);

    // Explicitly passing 14 keeps post-8th grade recruitment intact
    const save14 = createNewSaveGame(2, 'Kacper Starszy', 14);
    expect(save14.schoolTypeId).toBeUndefined();
    expect(save14.hasCompletedPrimarySchool).toBe(true);
    expect(save14.schoolEnrollmentPending).toBe(true);

    // Advance age-10 save across end of June of 8th grade graduation
    let gradPrep: SaveGame = {
      ...save,
      schoolTypeId: 'primary',
      schoolYear: 8,
      currentDate: '2030-05-31',
      lastSalaryPaidMonth: '2030-05',
    };
    gradPrep = advanceDays(gradPrep, 1, 'Koniec roku szkolnego');
    expect(gradPrep.schoolTypeId).toBeUndefined();
    expect(gradPrep.hasCompletedPrimarySchool).toBe(true);
    expect(gradPrep.schoolEnrollmentPending).toBe(true);
    expect(gradPrep.inSchool).toBe(false);
  });

  it('lets the player meet male/female peers at school, build closeness/romance, date, and break up', () => {
    let save = createNewSaveGame(1, 'Zosia Kowalska');
    const meetFemale = meetNewSchoolPeer(save, 'female');
    expect(meetFemale.error).toBeUndefined();
    expect(meetFemale.peer?.gender).toBe('female');
    save = meetFemale.nextState;

    const meetMale = meetNewSchoolPeer(save, 'male');
    expect(meetMale.error).toBeUndefined();
    expect(meetMale.peer?.gender).toBe('male');
    save = meetMale.nextState;

    const targetId = meetFemale.peer!.id;
    // Trying to date immediately fails with too-low romance/closeness
    const tooEarly = interactWithSchoolPeer(save, targetId, 'ask_relationship');
    expect(tooEarly.error).toBeTruthy();

    // Build closeness and romance
    for (let i = 0; i < 4; i++) {
      const h = interactWithSchoolPeer(save, targetId, 'hangout');
      save = h.nextState;
      const f = interactWithSchoolPeer(save, targetId, 'flirt');
      save = f.nextState;
    }

    const socialBeforeDate = getNormalizedSchoolSocial(save);
    const peerNow = socialBeforeDate.peers.find((p) => p.id === targetId)!;
    expect(peerNow.romance).toBeGreaterThanOrEqual(35);

    const relRes = interactWithSchoolPeer(save, targetId, 'ask_relationship');
    expect(relRes.error).toBeUndefined();
    save = relRes.nextState;
    expect(save.schoolSocial?.activePartnerId).toBe(targetId);

    const dateRes = interactWithSchoolPeer(save, targetId, 'date_school');
    expect(dateRes.error).toBeUndefined();
    save = dateRes.nextState;
    expect(save.schoolSocial?.peers.find((p) => p.id === targetId)?.datesCount).toBe(1);

    const breakupRes = interactWithSchoolPeer(save, targetId, 'breakup');
    expect(breakupRes.error).toBeUndefined();
    save = breakupRes.nextState;
    expect(save.schoolSocial?.activePartnerId).toBeNull();
    expect(save.schoolSocial?.peers.find((p) => p.id === targetId)?.relation).toBe('ex');
  });

  it('supports family profile siblings and validates licensed drivers in prepareFamilyCarRide', () => {
    const base = createNewSaveGame(1, 'Michał Zieliński', 10, {
      ...DEFAULT_START_PREFERENCES,
      parentsWealth: 'wysoki',
      parentsVehicle: getDefaultParentsVehicleForWealth('wysoki'),
      familyRelation: 'bliskie',
    });

    const vehicles = getParentsAvailableVehicles(base);
    expect(vehicles.length).toBeGreaterThan(0);

    const siblings: FamilySiblingSpec[] = [
      {
        id: 'sib_adult',
        firstName: 'Julia',
        lastName: 'Zielińska',
        gender: 'siostra',
        relationLabel: 'Siostra',
        age: 20,
        occupation: 'Studentka medycyny',
        hasDrivingLicense: true,
        relationshipWarmth: 82,
      },
      {
        id: 'sib_young',
        firstName: 'Oliwier',
        lastName: 'Zieliński',
        gender: 'brat',
        relationLabel: 'Brat',
        age: 13,
        occupation: 'Uczeń SP (7. kl.)',
        hasDrivingLicense: false,
        relationshipWarmth: 75,
      },
    ];

    const withSiblings: SaveGame = {
      ...base,
      familyProfile: {
        ...base.familyProfile!,
        siblings,
      },
    };

    const drivers = getEligibleFamilyRideDrivers(withSiblings);
    expect(drivers.some((d) => d.id === 'mama' && d.canDrive)).toBe(true);
    expect(drivers.some((d) => d.id === 'tata' && d.canDrive)).toBe(true);
    expect(drivers.some((d) => d.id === 'sib_adult' && d.canDrive)).toBe(true);
    expect(drivers.some((d) => d.id === 'sib_young' && !d.canDrive)).toBe(true);

    // Adult licensed sister can drive the parents' vehicle
    const okRide = prepareFamilyCarRide(withSiblings, vehicles[0].id, 'sib_adult', 'Szkoła');
    expect(okRide.error).toBeUndefined();
    expect(okRide.driver?.id).toBe('sib_adult');

    // Underage brother without license is blocked cleanly
    const blockedRide = prepareFamilyCarRide(withSiblings, vehicles[0].id, 'sib_young', 'Szkoła');
    expect(blockedRide.error).toBeTruthy();
  });

  it('handles underage askParentsToBuyItem approvals, budget/relation checks, and adult rejections', () => {
    const baseRich = createNewSaveGame(1, 'Janek Mazur', 10, {
      ...DEFAULT_START_PREFERENCES,
      parentsWealth: 'bardzo_wysoki',
      parentsVehicle: getDefaultParentsVehicleForWealth('bardzo_wysoki'),
      familyRelation: 'bliskie',
    });
    const underageWealthy: SaveGame = {
      ...baseRich,
      familyProfile: {
        ...baseRich.familyProfile!,
        wealthTier: 'bardzo_bogata',
      },
    };

    const gsmRes = askParentsToBuyItem(underageWealthy, {
      channel: 'gsm',
      phoneId: 'poco_c65',
    });
    expect(gsmRes.approved).toBe(true);
    expect(getOwnedPhonesList(gsmRes.nextState).some((p) => p.phoneId === 'poco_c65')).toBe(true);

    const onlineRes = askParentsToBuyItem(gsmRes.nextState, {
      channel: 'online',
      kind: 'electronics',
      itemId: 'pb_compact_10k',
      storeName: 'ElectroNet.pl',
      storeKey: '__electronet__',
    });
    expect(onlineRes.approved).toBe(true);
    expect((onlineRes.nextState.onlineOrders || []).length).toBeGreaterThan(0);

    // Poor family with tight budget denies expensive luxury phone
    const basePoor = createNewSaveGame(2, 'Oskar Biedny', 10, {
      ...DEFAULT_START_PREFERENCES,
      parentsWealth: 'niski',
      familyRelation: 'normalne',
    });
    const underagePoor: SaveGame = {
      ...basePoor,
      familyProfile: {
        ...basePoor.familyProfile!,
        wealthTier: 'biedna',
      },
    };
    const deniedPoor = askParentsToBuyItem(underagePoor, {
      channel: 'gsm',
      phoneId: 'iphone_duo',
    });
    expect(deniedPoor.approved).toBe(false);

    // No-contact family denies any request
    const noContact = createNewSaveGame(3, 'Marek Osobno', 10, {
      ...DEFAULT_START_PREFERENCES,
      familyRelation: 'brak_kontaktu',
    });
    const deniedNoContact = askParentsToBuyItem(noContact, {
      channel: 'gsm',
      phoneId: 'poco_c65',
    });
    expect(deniedNoContact.approved).toBe(false);

    // Adult (18+) is told they manage their own purchases
    const adult = createNewSaveGame(3, 'Dorosły Gracz', 19);
    const deniedAdult = askParentsToBuyItem(adult, {
      channel: 'gsm',
      phoneId: 'poco_c65',
    });
    expect(deniedAdult.approved).toBe(false);
  });
});
