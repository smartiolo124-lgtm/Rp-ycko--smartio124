import { describe, expect, it } from 'vitest';
import {
  calculateModelConfiguration,
  DEFAULT_UNDER_DASH_BACKDROP_ID,
  getDefaultDraftForModel,
  getUnderDashBackdropById,
  getUnderDashBackdropCss,
  SHOWROOM_MODELS,
  UNDER_DASH_BACKDROP_CATALOG,
} from '../cars';
import { buyShowroomCar, createNewSaveGame } from '../engine';
import {
  isUnderDashBackdropUnlocked,
  purchaseUnderDashBackdropForCar,
} from '../universalConfiguratorCatalog';

describe('Under-dash & steering-wheel backdrop catalog, dealership config, and purchases', () => {
  it('provides 20 unique backdrop options including dark default, white, cream, and carbon', () => {
    expect(UNDER_DASH_BACKDROP_CATALOG.length).toBeGreaterThanOrEqual(18);
    const ids = new Set(UNDER_DASH_BACKDROP_CATALOG.map((b) => b.id));
    expect(ids.size).toBe(UNDER_DASH_BACKDROP_CATALOG.length);

    const def = getUnderDashBackdropById(undefined);
    expect(def.id).toBe(DEFAULT_UNDER_DASH_BACKDROP_ID);
    expect(def.price).toBe(0);
    expect(def.isLight).toBe(false);

    expect(UNDER_DASH_BACKDROP_CATALOG.some((b) => b.id === 'biala_perla' && b.price > 0)).toBe(true);
    expect(UNDER_DASH_BACKDROP_CATALOG.some((b) => b.id === 'kremowe_ekskluzywne' && b.price > 0)).toBe(true);
    expect(UNDER_DASH_BACKDROP_CATALOG.some((b) => b.id === 'karbon_3d' && b.pattern === 'carbon')).toBe(true);

    const dayCss = getUnderDashBackdropCss('biala_perla', { isNight: false });
    const nightCss = getUnderDashBackdropCss('biala_perla', { isNight: true });
    expect(dayCss.backgroundImage).toBeTruthy();
    expect(nightCss.backgroundImage).not.toBe(dayCss.backgroundImage);
  });

  it('includes under-dash backdrop pricing cleanly in dealership configurator totals', () => {
    const model = SHOWROOM_MODELS[0];
    const baseDraft = getDefaultDraftForModel(model);
    const baseCalc = calculateModelConfiguration(model, baseDraft);
    expect(baseCalc.config.underDashBackdropId).toBe(DEFAULT_UNDER_DASH_BACKDROP_ID);
    expect(baseCalc.breakdown.underDashBackdropPrice).toBe(0);

    const creamOpt = getUnderDashBackdropById('kremowe_ekskluzywne');
    const creamCalc = calculateModelConfiguration(model, {
      ...baseDraft,
      underDashBackdropId: creamOpt.id,
    });
    expect(creamCalc.config.underDashBackdropId).toBe(creamOpt.id);
    expect(creamCalc.config.underDashBackdropHex).toBe(creamOpt.hex);
    expect(creamCalc.breakdown.underDashBackdropPrice).toBe(creamOpt.price);
    expect(creamCalc.totalPrice).toBe(baseCalc.totalPrice + creamOpt.price);

    // Switching option replaces price without double counting
    const whiteOpt = getUnderDashBackdropById('biala_perla');
    const whiteCalc = calculateModelConfiguration(model, {
      ...creamCalc.draft,
      underDashBackdropId: whiteOpt.id,
    });
    expect(whiteCalc.totalPrice).toBe(baseCalc.totalPrice + whiteOpt.price);
  });

  it('allows purchasing new backdrops once and switching back to owned/default colors for free', () => {
    const model = SHOWROOM_MODELS[0];
    const draft = getDefaultDraftForModel(model);
    let save = createNewSaveGame(1, 'Tomek Test', 25);
    save = {
      ...save,
      bankBalance: 5_000_000,
      cashBalance: 10_000,
      balance: 5_010_000,
    };

    const calc = calculateModelConfiguration(model, draft);
    const bought = buyShowroomCar(
      save,
      calc.config,
      calc.totalPrice,
      calc.monthlyUpkeep,
      0,
      'bank'
    );
    expect(bought.error).toBeUndefined();
    save = bought.nextState;
    const car = save.ownedCars[0];
    expect(isUnderDashBackdropUnlocked(car, DEFAULT_UNDER_DASH_BACKDROP_ID)).toBe(true);
    expect(isUnderDashBackdropUnlocked(car, 'biala_perla')).toBe(false);

    const bankBefore = save.bankBalance;
    const whiteOpt = getUnderDashBackdropById('biala_perla');
    const buyWhite = purchaseUnderDashBackdropForCar(save, car.id, whiteOpt.id, 'bank');
    expect(buyWhite.ok).toBe(true);
    save = buyWhite.nextState;
    expect(save.bankBalance).toBe(bankBefore - whiteOpt.price);
    expect(save.ownedCars[0].config.underDashBackdropId).toBe(whiteOpt.id);
    expect(isUnderDashBackdropUnlocked(save.ownedCars[0], whiteOpt.id)).toBe(true);

    // Switch back to dark default (0 zł)
    const bankAfterBuy = save.bankBalance;
    const txCountBefore = save.transactions.length;
    const backToDark = purchaseUnderDashBackdropForCar(save, car.id, DEFAULT_UNDER_DASH_BACKDROP_ID, 'bank');
    expect(backToDark.ok).toBe(true);
    save = backToDark.nextState;
    expect(save.bankBalance).toBe(bankAfterBuy);
    expect(save.transactions.length).toBe(txCountBefore);

    // Switch back to already-purchased white (0 zł)
    const backToWhite = purchaseUnderDashBackdropForCar(save, car.id, whiteOpt.id, 'bank');
    expect(backToWhite.ok).toBe(true);
    save = backToWhite.nextState;
    expect(save.bankBalance).toBe(bankAfterBuy);
    expect(save.ownedCars[0].config.underDashBackdropId).toBe(whiteOpt.id);

    // Reject purchase when player lacks funds
    const brokeSave = { ...save, bankBalance: 100, cashBalance: 50, balance: 150 };
    const failedBuy = purchaseUnderDashBackdropForCar(brokeSave, car.id, 'karbon_3d', 'bank');
    expect(failedBuy.ok).toBe(false);
  });
});
