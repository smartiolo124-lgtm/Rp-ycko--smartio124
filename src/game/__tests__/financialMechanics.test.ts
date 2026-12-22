import { describe, expect, it } from 'vitest';
import {
  DEFAULT_START_PREFERENCES,
  JUNIOR_INVEST_LIMIT,
} from '../catalog';
import {
  buyMarketAsset,
  createNewSaveGame,
  depositCashToCasino,
  depositToCasino,
  getCasinoCashTurnoverStatus,
  getMaxFamilyLoanLimit,
  getNetWorth,
  getPortfolioCostBasis,
  getPortfolioValue,
  getTotalBankDebt,
  getTotalFamilyDebt,
  recordCasinoRound,
  repayFamilyLoan,
  requestFamilyLoan,
  sellMarketAsset,
  sendBankTransfer,
  transferSavings,
  withdrawFromCasino,
} from '../engine';

describe('Net Worth, Savings & Bank Transfers', () => {
  it('computes net worth across liquid balances, savings, stashes, market holdings, and debts', () => {
    let save = createNewSaveGame(1, 'Inwestor Jan', 22, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    save = {
      ...save,
      balance: 10000,
      bankBalance: 10000,
      cashBalance: 1500,
      underBedCash: 2500,
      savingsBalance: 6000,
      ownedCars: [],
      holdings: {},
      familyLoans: [
        {
          id: 'fl1',
          lender: 'Rodzice',
          principal: 2000,
          remaining: 1200,
          reason: 'Kaucja',
          borrowedDate: save.currentDate,
          dueDate: save.currentDate,
          overdue: false,
          repaid: false,
        },
      ],
      bankLoans: [
        {
          id: 'bl1',
          productId: 'cash_standard',
          name: 'Kredyt',
          lender: 'mBank',
          principal: 5000,
          remainingBalance: 3800,
          apr: 12,
          totalMonths: 12,
          remainingMonths: 8,
          monthlyInstallment: 450,
          startDate: save.currentDate,
          nextDueDate: save.currentDate,
          missedPayments: 0,
          penaltyAccrued: 0,
          status: 'active',
        },
      ],
    };

    expect(getTotalFamilyDebt(save)).toBe(1200);
    expect(getTotalBankDebt(save)).toBe(3800);
    // 10000 + 1500 + 2500 + 6000 - 1200 - 3800 = 15000
    expect(getNetWorth(save)).toBe(15000);
  });

  it('transfers funds between checking and savings and executes BLIK/bank transfers', () => {
    let save = createNewSaveGame(1, 'Klient mBank', 24, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    save = { ...save, balance: 5000, bankBalance: 5000, savingsBalance: 0 };

    const tooSmall = transferSavings(save, 5, 'to_savings');
    expect(tooSmall.error).toBeDefined();

    const toSav = transferSavings(save, 1500, 'to_savings');
    expect(toSav.error).toBeUndefined();
    expect(toSav.nextState.balance).toBe(3500);
    expect(toSav.nextState.savingsBalance).toBe(1500);

    const overWithdraw = transferSavings(toSav.nextState, 2000, 'to_checking');
    expect(overWithdraw.error).toBeDefined();

    const toChk = transferSavings(toSav.nextState, 500, 'to_checking');
    expect(toChk.error).toBeUndefined();
    expect(toChk.nextState.balance).toBe(4000);
    expect(toChk.nextState.savingsBalance).toBe(1000);

    const blik = sendBankTransfer(toChk.nextState, '+48 600 100 200', 'Obiad', 120, 'blik');
    expect(blik.error).toBeUndefined();
    expect(blik.nextState.balance).toBe(3880);
    expect(blik.nextState.transactions[0].title).toContain('BLIK');

    const overdraftTransfer = sendBankTransfer(blik.nextState, 'Jan', 'Za dużo', 99999);
    expect(overdraftTransfer.error).toBeDefined();
  });
});

describe('Stock & Crypto Market Trading Mechanics', () => {
  it('enforces age restrictions and 2000 PLN junior portfolio cap for minors', () => {
    let minor = createNewSaveGame(1, 'Młody Inwestor', 15, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    minor = { ...minor, balance: 5000, bankBalance: 5000 };

    const nonJuniorAsset = minor.market.find((m) => !m.juniorAllowed);
    const juniorAsset = minor.market.find((m) => m.juniorAllowed)!;
    expect(juniorAsset).toBeDefined();

    if (nonJuniorAsset) {
      const blockedRisk = buyMarketAsset(minor, nonJuniorAsset.symbol, 200);
      expect(blockedRisk.error).toContain('18 lat');
    }

    const overLimit = buyMarketAsset(minor, juniorAsset.symbol, JUNIOR_INVEST_LIMIT + 100);
    expect(overLimit.error).toContain('Junior');

    const okBuy = buyMarketAsset(minor, juniorAsset.symbol, 1000);
    expect(okBuy.error).toBeUndefined();
    expect(getPortfolioValue(okBuy.nextState)).toBeCloseTo(1000, 1);
  });

  it('tracks weighted average cost basis and realized PnL across buys and sales', () => {
    let adult = createNewSaveGame(1, 'Trader Jan', 25, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    const asset = adult.market[0];
    // Fix deterministic price = 100 PLN
    adult = {
      ...adult,
      balance: 10000,
      bankBalance: 10000,
      realizedPnL: 0,
      market: adult.market.map((m) =>
        m.symbol === asset.symbol ? { ...m, currentPrice: 100 } : m
      ),
    };

    const buy1 = buyMarketAsset(adult, asset.symbol, 1000).nextState; // 10 units @ 100
    // Price doubles to 200 PLN -> buy another 1000 PLN (5 units @ 200) -> avgCost = 2000 / 15 = 133.333...
    const at200 = {
      ...buy1,
      market: buy1.market.map((m) =>
        m.symbol === asset.symbol ? { ...m, currentPrice: 200 } : m
      ),
    };
    const buy2 = buyMarketAsset(at200, asset.symbol, 1000).nextState;
    expect(buy2.holdings[asset.symbol].quantity).toBeCloseTo(15, 6);
    expect(getPortfolioCostBasis(buy2)).toBeCloseTo(2000, 2);
    expect(getPortfolioValue(buy2)).toBeCloseTo(3000, 2);

    // Sell 100% at 200 -> proceeds 3000, realized profit +1000
    const sold = sellMarketAsset(buy2, asset.symbol, 1);
    expect(sold.error).toBeUndefined();
    expect(sold.nextState.holdings[asset.symbol]).toBeUndefined();
    expect(sold.nextState.realizedPnL).toBeCloseTo(1000, 2);
    expect(sold.nextState.balance).toBeCloseTo(11000, 2);
  });
});

describe('Family Loans & Trust Loop', () => {
  it('blocks family loans when no contact with parents or low trust', () => {
    const noContact = createNewSaveGame(1, 'Samotny Jan', 17, {
      ...DEFAULT_START_PREFERENCES,
      familyRelation: 'brak_kontaktu',
      parentsWealth: 'wysoki',
      startSchoolMode: 'skip',
    });
    expect(getMaxFamilyLoanLimit(noContact)).toBe(0);
    const denied = requestFamilyLoan(noContact, 200, 'Kurs', 30);
    expect(denied.approved).toBe(false);

    const lowTrust = createNewSaveGame(2, 'Nieufny Jan', 17, {
      ...DEFAULT_START_PREFERENCES,
      familyRelation: 'normalne',
      parentsWealth: 'sredni',
      startSchoolMode: 'skip',
    });
    const deniedTrust = requestFamilyLoan({ ...lowTrust, trust: 15 }, 200, 'Rower', 30);
    expect(deniedTrust.approved).toBe(false);
  });

  it('approves family loan, credits bank balance, and restores trust on full repayment', () => {
    let save = createNewSaveGame(1, 'Syn Jan', 18, {
      ...DEFAULT_START_PREFERENCES,
      familyRelation: 'wzorowe',
      parentsWealth: 'wysoki',
      startSchoolMode: 'skip',
    });
    save = {
      ...save,
      balance: 1000,
      bankBalance: 1000,
      trust: 70,
      startPreferences: { ...(save.startPreferences ?? DEFAULT_START_PREFERENCES), parentsWealth: 'wysoki' },
    };
    const limit = getMaxFamilyLoanLimit(save);
    expect(limit).toBeGreaterThanOrEqual(500);

    const loanRes = requestFamilyLoan(save, 500, 'Naprawa laptopa', 30, 'Tata');
    expect(loanRes.approved).toBe(true);
    expect(loanRes.nextState.balance).toBe(1500);
    expect(loanRes.nextState.familyLoans.length).toBe(1);
    expect(loanRes.nextState.trust).toBe(68);

    const loanId = loanRes.nextState.familyLoans[0].id;
    const partial = repayFamilyLoan(loanRes.nextState, loanId, 200);
    expect(partial.error).toBeUndefined();
    expect(partial.nextState.familyLoans[0].remaining).toBe(300);
    expect(partial.nextState.familyLoans[0].repaid).toBe(false);

    const full = repayFamilyLoan(partial.nextState, loanId);
    expect(full.error).toBeUndefined();
    expect(full.nextState.familyLoans[0].remaining).toBe(0);
    expect(full.nextState.familyLoans[0].repaid).toBe(true);
    expect(full.nextState.familyLoansRepaidOnTime).toBe(1);
    expect(full.nextState.balance).toBe(1000);
  });
});

describe('Casino Wallet & AML Cash Turnover Requirement', () => {
  it('blocks underage players and transfers funds between mBank and Casino cleanly', () => {
    const minor = createNewSaveGame(1, 'Nastolatek', 17, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    expect(depositToCasino(minor, 100).error).toContain('18+');

    let adult = createNewSaveGame(2, 'Gracz 18+', 23, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    adult = { ...adult, balance: 2000, bankBalance: 2000, casinoBalance: 0 };

    const dep = depositToCasino(adult, 500);
    expect(dep.error).toBeUndefined();
    expect(dep.nextState.balance).toBe(1500);
    expect(dep.nextState.casinoBalance).toBe(500);

    // Bank deposit has no AML cash wager lock -> immediate withdrawal works
    const wd = withdrawFromCasino(dep.nextState, 200);
    expect(wd.error).toBeUndefined();
    expect(wd.nextState.balance).toBe(1700);
    expect(wd.nextState.casinoBalance).toBe(300);
  });

  it('enforces 1x AML cash turnover lock on cash deposits until wagered or bust', () => {
    let adult = createNewSaveGame(1, 'Gracz Kasyno', 24, {
      ...DEFAULT_START_PREFERENCES,
      startSchoolMode: 'skip',
    });
    adult = { ...adult, cashBalance: 600, balance: 1000, bankBalance: 1000, casinoBalance: 0 };

    // Outside casino building -> rejected
    const outside = depositCashToCasino(adult, 400, { insideCasinoBuilding: false });
    expect(outside.error).toBeDefined();

    // Inside casino building -> accepted with 400 PLN wager requirement
    const inside = depositCashToCasino(adult, 400, { insideCasinoBuilding: true });
    expect(inside.error).toBeUndefined();
    expect(inside.nextState.cashBalance).toBe(200);
    expect(inside.nextState.casinoBalance).toBe(400);

    const statusBefore = getCasinoCashTurnoverStatus(inside.nextState);
    expect(statusBefore.unlocked).toBe(false);
    expect(statusBefore.remaining).toBe(400);

    // Bank withdrawal blocked while cash turnover incomplete
    const blockedWithdraw = withdrawFromCasino(inside.nextState, 400);
    expect(blockedWithdraw.error).toContain('zablokowana');

    // Wager 250 (partial) -> still locked (remaining 150)
    const afterRound1 = recordCasinoRound(inside.nextState, 'Ruletka', 250, 250, 'Break-even');
    expect(getCasinoCashTurnoverStatus(afterRound1).remaining).toBe(150);
    expect(withdrawFromCasino(afterRound1, 100).error).toBeDefined();

    // Wager another 200 -> unlocks turnover requirement -> withdrawal succeeds
    const afterRound2 = recordCasinoRound(afterRound1, 'Ruletka', 200, 300, 'Wygrana');
    expect(getCasinoCashTurnoverStatus(afterRound2).unlocked).toBe(true);
    expect(afterRound2.casinoBalance).toBe(500);

    const allowedWithdraw = withdrawFromCasino(afterRound2, 500);
    expect(allowedWithdraw.error).toBeUndefined();
    expect(allowedWithdraw.nextState.balance).toBe(1500);
    expect(allowedWithdraw.nextState.casinoBalance).toBe(0);

    // Busting balance to 0 also clears AML turnover lock
    const bust = recordCasinoRound(inside.nextState, 'Slot', 400, 0, 'Przegrana');
    expect(bust.casinoBalance).toBe(0);
    expect(getCasinoCashTurnoverStatus(bust).unlocked).toBe(true);
  });
});
