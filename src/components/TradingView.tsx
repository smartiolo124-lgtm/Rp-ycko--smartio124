import React, { useMemo, useState } from 'react';
import { FastForward, Lock, TrendingDown, TrendingUp } from 'lucide-react';
import { formatPLN, formatShortDatePL, getExactAge, JUNIOR_INVEST_LIMIT } from '../game/catalog';
import {
  buyMarketAsset,
  getPortfolioCostBasis,
  getPortfolioValue,
  sellMarketAsset,
} from '../game/engine';
import { MarketAsset, SaveGame } from '../game/types';
import { FleetFuelAndOcStatusCard } from './FleetFuelAndOcStatusCard';

interface TradingViewProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onAdvanceDay: () => void;
}

const PriceChart: React.FC<{ asset: MarketAsset }> = ({ asset }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const points = asset.history;

  const { minPrice, maxPrice, pathD, areaD, coords, isPositive } = useMemo(() => {
    const prices = points.map((p) => p.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = max - min || max * 0.05 || 1;
    const width = 640;
    const height = 220;
    const padX = 12;
    const padY = 18;

    const computedCoords = points.map((p, i) => {
      const x = padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
      const y = height - padY - ((p.price - min) / span) * (height - padY * 2);
      return { x, y, date: p.date, price: p.price };
    });

    const line = computedCoords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${computedCoords[computedCoords.length - 1].x.toFixed(1)} ${height} L ${computedCoords[0].x.toFixed(1)} ${height} Z`;

    return {
      minPrice: min,
      maxPrice: max,
      pathD: line,
      areaD: area,
      coords: computedCoords,
      isPositive: points[points.length - 1].price >= points[0].price,
    };
  }, [points]);

  const activePoint = hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : coords[coords.length - 1];
  const strokeColor = isPositive ? '#059669' : '#dc2626';
  const fillId = `chartGrad_${asset.symbol}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-mono tabular-nums">
          {formatShortDatePL(activePoint.date)} · Kurs: <strong className="text-slate-900 dark:text-slate-100">{formatPLN(activePoint.price)}</strong>
        </span>
        <span className="font-mono tabular-nums">
          Zakres: {formatPLN(minPrice)} – {formatPLN(maxPrice)}
        </span>
      </div>

      <div className="relative w-full overflow-hidden rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60">
        <svg
          viewBox="0 0 640 220"
          className="w-full h-56 block select-none"
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = (e.clientX - rect.left) / rect.width;
            const idx = Math.max(0, Math.min(coords.length - 1, Math.round(ratio * (coords.length - 1))));
            setHoverIdx(idx);
          }}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal grid */}
          {[0.25, 0.5, 0.75].map((r) => (
            <line
              key={r}
              x1={12}
              x2={628}
              y1={220 * r}
              y2={220 * r}
              stroke="#e2e8f0"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          ))}

          <path d={areaD} fill={`url(#${fillId})`} />
          <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinejoin="round" />

          {activePoint && (
            <>
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={12}
                y2={208}
                stroke="#94a3b8"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <circle cx={activePoint.x} cy={activePoint.y} r="4.5" fill={strokeColor} stroke="#ffffff" strokeWidth="2" />
            </>
          )}
        </svg>
      </div>
    </div>
  );
};

export const TradingView: React.FC<TradingViewProps> = ({ save, onUpdateSave, onAdvanceDay }) => {
  const [selectedSymbol, setSelectedSymbol] = useState<string>(save.market[1]?.symbol || 'SPY');
  const [buyInput, setBuyInput] = useState<string>('200');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const age = getExactAge(save.birthDate, save.currentDate);
  const isAdult = age.years >= 18;

  const selectedAsset = save.market.find((a) => a.symbol === selectedSymbol) ?? save.market[0];
  const holding = save.holdings[selectedAsset.symbol];

  const portfolioValue = getPortfolioValue(save);
  const costBasis = getPortfolioCostBasis(save);
  const unrealizedPnL = portfolioValue - costBasis;
  const unrealizedPct = costBasis > 0 ? (unrealizedPnL / costBasis) * 100 : 0;

  const dailyPct =
    selectedAsset.previousPrice > 0
      ? ((selectedAsset.currentPrice - selectedAsset.previousPrice) / selectedAsset.previousPrice) * 100
      : 0;

  const periodStartPrice = selectedAsset.history[0]?.price ?? selectedAsset.currentPrice;
  const periodPct =
    periodStartPrice > 0 ? ((selectedAsset.currentPrice - periodStartPrice) / periodStartPrice) * 100 : 0;

  const lockedForMinor = !isAdult && !selectedAsset.juniorAllowed;

  const handleBuy = () => {
    const val = Number(buyInput.replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) {
      setNotice({ type: 'err', text: 'Wpisz poprawną kwotę zakupu w zł.' });
      return;
    }
    const res = buyMarketAsset(save, selectedAsset.symbol, val);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Zrealizowano zakup.' });
  };

  const handleSell = (fraction: number) => {
    const res = sellMarketAsset(save, selectedAsset.symbol, fraction);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    onUpdateSave(res.nextState);
    setNotice({ type: 'ok', text: res.message || 'Zrealizowano sprzedaż.' });
  };

  const holdingValue = holding ? holding.quantity * selectedAsset.currentPrice : 0;
  const holdingCost = holding ? holding.quantity * holding.avgCost : 0;
  const holdingPnL = holdingValue - holdingCost;
  const holdingPnLPct = holdingCost > 0 ? (holdingPnL / holdingCost) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Portfolio KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Wartość portfela</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatPLN(portfolioValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Wolna gotówka: {formatPLN(save.balance)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Niezrealizowany P&L (otwarte)</p>
          <p className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${unrealizedPnL >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {formatPLN(unrealizedPnL, true)}
          </p>
          <p className={`mt-1 text-xs font-mono tabular-nums ${unrealizedPnL >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {unrealizedPct >= 0 ? '+' : ''}
            {unrealizedPct.toFixed(2)}% od średniej ceny zakupu
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Zrealizowany P&L (zamknięte)</p>
          <p className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${save.realizedPnL >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {formatPLN(save.realizedPnL, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Suma zysków/strat ze sprzedaży</p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Status rachunku maklerskiego</p>
          <p className="mt-1.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {isAdult ? 'Pełny dostęp (18+)' : 'Konto Junior (<18 lat)'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isAdult
              ? 'Akcje, ETF, obligacje i kryptowaluty'
              : `ETF i obligacje · limit ${formatPLN(JUNIOR_INVEST_LIMIT)}`}
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            notice.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Main Trading Desk */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Left Market Watchlist */}
        <div className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Instrumenty rynkowe</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">{save.market.length} walorów</span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {save.market.map((asset) => {
              const pct =
                asset.previousPrice > 0
                  ? ((asset.currentPrice - asset.previousPrice) / asset.previousPrice) * 100
                  : 0;
              const owned = save.holdings[asset.symbol];
              const isSelected = asset.symbol === selectedAsset.symbol;
              const isLocked = !isAdult && !asset.juniorAllowed;

              return (
                <button
                  key={asset.symbol}
                  type="button"
                  onClick={() => {
                    setSelectedSymbol(asset.symbol);
                    setNotice(null);
                  }}
                  className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-slate-50 dark:bg-slate-800/80' : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">{asset.symbol}</span>
                      <span className="text-xs text-slate-400">· {asset.category}</span>
                      {isLocked && <Lock className="w-3 h-3 text-slate-400" />}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{asset.name}</p>
                    {owned && owned.quantity > 0 && (
                      <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                        Posiadasz: {formatPLN(owned.quantity * asset.currentPrice)}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatPLN(asset.currentPrice)}
                    </p>
                    <p
                      className={`font-mono text-xs tabular-nums ${
                        pct >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {pct >= 0 ? '+' : ''}
                      {pct.toFixed(2)}%
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Chart & Order Execution */}
        <div className="xl:col-span-8 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedAsset.category} · Zmienność dzienna ~{(selectedAsset.dailyVolatility * 100).toFixed(1)}%
                  {!selectedAsset.juniorAllowed ? ' · Wymagane 18+' : ' · Dostępne od 17 lat'}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {selectedAsset.name} ({selectedAsset.symbol})
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 max-w-xl">{selectedAsset.description}</p>
              </div>

              <div className="flex flex-col sm:items-end gap-2 shrink-0">
                <div className="sm:text-right">
                  <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatPLN(selectedAsset.currentPrice)}
                  </p>
                  <p className="text-xs font-mono tabular-nums flex items-center sm:justify-end gap-1">
                    {dailyPct >= 0 ? (
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                    )}
                    <span className={dailyPct >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                      1d: {dailyPct >= 0 ? '+' : ''}
                      {dailyPct.toFixed(2)}%
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className={periodPct >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                      Okres: {periodPct >= 0 ? '+' : ''}
                      {periodPct.toFixed(1)}%
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onAdvanceDay}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  Kolejna sesja (+1 dzień)
                </button>
              </div>
            </div>

            <PriceChart asset={selectedAsset} />

            {/* Current Holding Breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Posiadana ilość</p>
                <p className="mt-1 font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {holding ? holding.quantity.toFixed(4) : '0.0000'} {selectedAsset.symbol}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Średnia cena zakupu</p>
                <p className="mt-1 font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {holding ? formatPLN(holding.avgCost) : '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Wartość pozycji</p>
                <p className="mt-1 font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatPLN(holdingValue)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Wynik pozycji (P&L)</p>
                <p className={`mt-1 font-mono font-semibold tabular-nums ${holdingPnL >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                  {holding ? `${formatPLN(holdingPnL, true)} (${holdingPnLPct >= 0 ? '+' : ''}${holdingPnLPct.toFixed(1)}%)` : '—'}
                </p>
              </div>
            </div>
          </section>

          {/* Buy / Sell Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Buy Box */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Kup {selectedAsset.symbol}</h3>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Saldo: {formatPLN(save.balance)}
                </span>
              </div>

              {lockedForMinor ? (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    Instrument zablokowany poniżej 18 lat
                  </p>
                  <p>
                    Jako nastolatek możesz inwestować w bezpieczne instrumenty z Konta Junior (Obligacje PL10Y oraz ETF SPY). Akcje i kryptowaluty odblokują się w dniu Twoich 18. urodzin (za {age.daysUntil18} dni).
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor="buyAmountInput">
                      Kwota inwestycji (PLN)
                    </label>
                    <input
                      id="buyAmountInput"
                      type="number"
                      min={10}
                      step={10}
                      value={buyInput}
                      onChange={(e) => setBuyInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[100, 250, 500, Math.floor(save.balance * 0.25), Math.floor(save.balance * 0.5)].map((preset, idx) => {
                      const label = idx === 3 ? '25% salda' : idx === 4 ? '50% salda' : `${preset} zł`;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setBuyInput(String(Math.max(10, preset)))}
                          className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-mono text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleBuy}
                    className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                  >
                    Kup {selectedAsset.symbol} za {formatPLN(Number(buyInput) || 0)}
                  </button>
                </>
              )}
            </section>

            {/* Sell Box */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">Sprzedaj {selectedAsset.symbol}</h3>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Pozycja: {formatPLN(holdingValue)}
                </span>
              </div>

              {!holding || holding.quantity <= 0 ? (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs text-slate-500 dark:text-slate-400">
                  Nie posiadasz obecnie jednostek {selectedAsset.symbol}. Kup walor po lewej stronie, aby otworzyć pozycję i śledzić zysk/stratę.
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Wybierz część pozycji do zamknięcia po aktualnym kursie rynkowym{' '}
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100">{formatPLN(selectedAsset.currentPrice)}</span>:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSell(0.25)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Sprzedaj 25%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSell(0.5)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Sprzedaj 50%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSell(0.75)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Sprzedaj 75%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSell(1)}
                      className="rounded-lg bg-slate-900 dark:bg-slate-100 px-3 py-2 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                    >
                      Zamknij 100%
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Fleet Fuel & OC Insurance Status Section */}
      <FleetFuelAndOcStatusCard
        save={save}
        onUpdateSave={onUpdateSave}
        title="Flota i aktywa transportowe — Stan paliwa i polisy OC"
        description="Monitoruj zapasy paliwa oraz status ważności ubezpieczeń OC wszystkich posiadanych pojazdów powiązanych z Twoim majątkiem."
        onSelectCar={(carId) => {
          onUpdateSave({
            ...save,
            selectedCarId: carId,
          });
        }}
      />
    </div>
  );
};
