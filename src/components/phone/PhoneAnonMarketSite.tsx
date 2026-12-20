import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Package,
  ShieldAlert,
  ShoppingCart,
  Star,
  User,
  Wallet,
} from 'lucide-react';
import { SaveGame } from '../../game/types';
import {
  PSYCHOACTIVE_CATALOG,
  PSYCHOACTIVE_CATEGORIES,
  PsychoactiveCategoryId,
  PsychoactiveId,
  getPsychoactiveListByCategory,
} from '../../game/psychoactiveCatalog';
import {
  ensurePsychoactiveState,
  markAnonNotificationsRead,
  pickupAnonMarketOrder,
  placeAnonMarketOrder,
  rateAnonVendor,
  topUpAnonWallet,
  updateAnonAlias,
  withdrawAnonWallet,
} from '../../game/psychoactiveEngine';

interface PhoneAnonMarketSiteProps {
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onBack?: () => void;
  onOpenSubstancesApp?: () => void;
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  opłacone: { label: 'Opłacone', cls: 'border-slate-600 text-slate-300 bg-slate-800/80' },
  pakowanie: { label: 'Pakowanie', cls: 'border-amber-600/60 text-amber-300 bg-amber-950/40' },
  w_drodze: { label: 'W drodze', cls: 'border-sky-600/60 text-sky-300 bg-sky-950/40' },
  gotowe_do_odbioru: { label: 'Gotowe do odbioru', cls: 'border-emerald-500/70 text-emerald-300 bg-emerald-950/50' },
  odebrane: { label: 'Odebrane', cls: 'border-slate-600 text-slate-400 bg-slate-900' },
  zagubione: { label: 'Zagubione', cls: 'border-amber-500/70 text-amber-300 bg-amber-950/50' },
  przechwycone_przez_policję: {
    label: 'Przechwycone przez służby',
    cls: 'border-rose-500/70 text-rose-300 bg-rose-950/50',
  },
};

export const PhoneAnonMarketSite: React.FC<PhoneAnonMarketSiteProps> = ({
  save,
  onUpdateSave,
  onBack,
  onOpenSubstancesApp,
}) => {
  const [tab, setTab] = useState<'catalog' | 'cart' | 'orders' | 'vendors' | 'wallet' | 'alerts'>('catalog');
  const [category, setCategory] = useState<PsychoactiveCategoryId>('opioids');
  const [selectedVendorId, setSelectedVendorId] = useState<string>('v_cichy');
  const [cart, setCart] = useState<Partial<Record<PsychoactiveId, number>>>({});
  const [walletInput, setWalletInput] = useState<string>('500');
  const [aliasDraft, setAliasDraft] = useState<string>('');
  const [ratingDraft, setRatingDraft] = useState<Record<string, { score: number; comment: string }>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const p = ensurePsychoactiveState(save);
  const market = p.anonMarket;
  const unreadCount = market.notifications.filter((n) => !n.read).length;

  const catalogItems = useMemo(() => getPsychoactiveListByCategory(category), [category]);
  const cartEntries = useMemo(
    () =>
      (Object.entries(cart) as Array<[PsychoactiveId, number]>)
        .filter(([, q]) => q > 0)
        .map(([id, qty]) => ({ spec: PSYCHOACTIVE_CATALOG[id], qty })),
    [cart]
  );
  const cartCount = cartEntries.reduce((s, e) => s + e.qty, 0);
  const cartTotal = cartEntries.reduce((s, e) => s + e.qty * e.spec.basePricePln, 0);

  const addToCart = (id: PsychoactiveId) => {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    setNotice(`Dodano do koszyka: ${PSYCHOACTIVE_CATALOG[id].name}`);
  };

  const changeQty = (id: PsychoactiveId, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  return (
    <div className="flex h-full flex-col bg-zinc-950 text-zinc-100">
      {/* Dark minimalist header */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-black px-3 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-zinc-800 p-1 text-zinc-300 hover:bg-zinc-900"
              aria-label="Wróć"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0">
            <div className="truncate text-xs font-black tracking-wider text-zinc-100">
              CICHY RYNEK <span className="font-mono text-[10px] font-normal text-zinc-500">.local</span>
            </div>
            <div className="truncate text-[10px] text-zinc-400">
              Profil: {market.alias} • Rep: {market.reputation}/100
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-emerald-400">
            {Math.round(market.walletBalancePln)} zł
          </span>
        </div>
      </div>

      {/* Fictional notice */}
      <div className="border-b border-zinc-800/80 bg-zinc-900/70 px-3 py-1 text-[10px] text-zinc-400">
        Fikcyjna strona w grze — brak prawdziwych adresów, płatności i usług zewnętrznych.
      </div>

      {/* Nav tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-zinc-800 bg-zinc-950 px-2 py-1.5 text-[11px]">
        {[
          { id: 'catalog' as const, label: 'Katalog', icon: null },
          { id: 'cart' as const, label: `Koszyk${cartCount > 0 ? ` (${cartCount})` : ''}`, icon: <ShoppingCart className="h-3 w-3" /> },
          { id: 'orders' as const, label: `Zamówienia (${market.orders.length})`, icon: <Package className="h-3 w-3" /> },
          { id: 'vendors' as const, label: 'Sprzedawcy', icon: <Star className="h-3 w-3" /> },
          { id: 'wallet' as const, label: 'Portfel', icon: <Wallet className="h-3 w-3" /> },
          { id: 'alerts' as const, label: `Alerty${unreadCount > 0 ? ` (${unreadCount})` : ''}`, icon: <Bell className="h-3 w-3" /> },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              if (t.id === 'alerts' && unreadCount > 0) {
                onUpdateSave(markAnonNotificationsRead(save));
              }
            }}
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 font-semibold transition ${
              tab === t.id
                ? 'border-zinc-500 bg-zinc-800 text-white'
                : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="mx-2.5 mt-2 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] text-zinc-200">
          {notice}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5 text-xs">
        {tab === 'catalog' && (
          <>
            <div className="flex gap-1 overflow-x-auto pb-1">
              {PSYCHOACTIVE_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium ${
                    category === c.id
                      ? 'border-zinc-400 bg-zinc-800 text-white'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {c.icon} {c.shortLabel}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {catalogItems.map((spec) => (
                <div
                  key={spec.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-900/80 p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-zinc-100">
                        {spec.icon} {spec.name}
                      </div>
                      <p className="mt-0.5 text-[10px] leading-snug text-zinc-400">{spec.summary}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-xs font-bold text-emerald-400">
                        {spec.basePricePln} zł
                      </div>
                      <div className="text-[9px] text-zinc-500">za 1 {spec.unitLabel}</div>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-rose-400/90">
                      Ryzyko: {spec.dangerLevel}/5 • Prawne: {spec.legalRiskLevel}/5
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(spec.id)}
                      className="rounded-md border border-zinc-600 bg-zinc-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-700"
                    >
                      + Do koszyka
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'cart' && (
          <div className="space-y-2.5">
            {cartEntries.length === 0 ? (
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 text-center text-zinc-400">
                Koszyk jest pusty. Wybierz pozycje z katalogu.
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  {cartEntries.map(({ spec, qty }) => (
                    <div
                      key={spec.id}
                      className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 p-2"
                    >
                      <div>
                        <div className="font-bold">
                          {spec.icon} {spec.name}
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          {qty} × {spec.basePricePln} zł = {qty * spec.basePricePln} zł
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => changeQty(spec.id, -1)}
                          className="h-6 w-6 rounded border border-zinc-700 bg-zinc-800 text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-mono text-xs">{qty}</span>
                        <button
                          type="button"
                          onClick={() => changeQty(spec.id, 1)}
                          className="h-6 w-6 rounded border border-zinc-700 bg-zinc-800 text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-2.5">
                  <label className="mb-1 block text-[10px] uppercase tracking-wider text-zinc-400">
                    Wybierz sprzedawcę
                  </label>
                  <select
                    value={selectedVendorId}
                    onChange={(e) => setSelectedVendorId(e.target.value)}
                    className="w-full rounded-md border border-zinc-700 bg-black px-2 py-1.5 text-xs text-zinc-100"
                  >
                    {market.vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.handle} (★ {v.rating.toFixed(1)}, pewność {v.reliabilityPct}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-lg border border-amber-700/50 bg-amber-950/30 p-2 text-[10px] text-amber-200">
                  <ShieldAlert className="mr-1 inline h-3 w-3" />
                  Każde zamówienie niesie ryzyko zagubienia lub przechwycenia przez policję (fikcyjne zdarzenie w grze).
                </div>

                <div className="flex items-center justify-between font-mono text-xs font-bold">
                  <span>Suma zamówienia:</span>
                  <span className="text-emerald-400">{cartTotal} zł</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const res = placeAnonMarketOrder(
                      save,
                      selectedVendorId,
                      cartEntries.map((e) => ({ substanceId: e.spec.id, qty: e.qty }))
                    );
                    onUpdateSave(res.nextState);
                    setNotice(res.message);
                    if (res.nextState !== save) {
                      setCart({});
                      setTab('orders');
                    }
                  }}
                  className="w-full rounded-lg bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-600"
                >
                  Złóż i opłać z portfela ({cartTotal} zł)
                </button>
              </>
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-2">
            {market.orders.length === 0 ? (
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 text-center text-zinc-400">
                Brak historii zamówień.
              </div>
            ) : (
              market.orders.map((ord) => {
                const st = STATUS_LABELS[ord.status] || { label: ord.status, cls: 'border-zinc-700 text-zinc-300' };
                const draft = ratingDraft[ord.id] || { score: 5, comment: '' };
                return (
                  <div key={ord.id} className="rounded-lg border border-zinc-800 bg-zinc-900 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-zinc-100">{ord.orderCode}</span>
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      Sprzedawca: {ord.vendorHandle} • {ord.totalPln} zł • {ord.createdDate}
                    </div>
                    <div className="text-[10px] text-zinc-300">
                      {ord.items.map((it) => `${PSYCHOACTIVE_CATALOG[it.substanceId].name} ×${it.qty}`).join(', ')}
                    </div>
                    {ord.status !== 'odebrane' && ord.status !== 'zagubione' && ord.status !== 'przechwycone_przez_policję' && (
                      <div className="text-[10px] text-zinc-400">
                        Punkt: {ord.locationLabel} • Czas: {ord.elapsedMinutes}/{ord.etaMinutes} min gry
                      </div>
                    )}
                    {ord.outcomeNote && <div className="text-[10px] text-amber-300">{ord.outcomeNote}</div>}

                    {ord.status === 'gotowe_do_odbioru' && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = pickupAnonMarketOrder(save, ord.id);
                          onUpdateSave(res.nextState);
                          setNotice(res.message);
                        }}
                        className="w-full rounded-md bg-emerald-700 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-600"
                      >
                        Odbierz (kod: {ord.pickupCode})
                      </button>
                    )}

                    {ord.status === 'odebrane' && !ord.rated && (
                      <div className="flex flex-col gap-1 border-t border-zinc-800 pt-1.5">
                        <div className="flex items-center gap-1 text-[10px] text-zinc-400">
                          <span>Oceń sprzedawcę:</span>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() =>
                                setRatingDraft((prev) => ({
                                  ...prev,
                                  [ord.id]: { ...draft, score: n },
                                }))
                              }
                              className={`px-1 ${draft.score >= n ? 'text-amber-400' : 'text-zinc-600'}`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={draft.comment}
                            onChange={(e) =>
                              setRatingDraft((prev) => ({
                                ...prev,
                                [ord.id]: { ...draft, comment: e.target.value },
                              }))
                            }
                            placeholder="Krótka opinia..."
                            className="flex-1 rounded border border-zinc-700 bg-black px-2 py-1 text-[10px]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateSave(rateAnonVendor(save, ord.id, draft.score, draft.comment));
                              setNotice('Dodano ocenę sprzedawcy.');
                            }}
                            className="rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-[10px] font-bold"
                          >
                            Wyślij
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {onOpenSubstancesApp && (
              <button
                type="button"
                onClick={onOpenSubstancesApp}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-900 py-2 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-800"
              >
                Przejdź do aplikacji „Substancje i uzależnienia”
              </button>
            )}
          </div>
        )}

        {tab === 'vendors' && (
          <div className="space-y-2">
            {market.vendors.map((v) => (
              <div key={v.id} className="rounded-lg border border-zinc-800 bg-zinc-900 p-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-100">{v.handle}</span>
                  <span className="font-mono text-[11px] text-amber-400">
                    ★ {v.rating.toFixed(1)} ({v.reviewCount})
                  </span>
                </div>
                <div className="text-[10px] text-zinc-400">
                  Zrealizowane: {v.completedOrders} • Pewność dostawy: {v.reliabilityPct}% • {v.deliverySpeedLabel}
                </div>
                {v.reviews.slice(0, 2).map((r) => (
                  <div key={r.id} className="rounded border border-zinc-800/80 bg-black/40 p-1.5 text-[10px] text-zinc-300">
                    <span className="font-semibold">{r.author}</span> (★{r.rating}): {r.comment}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {tab === 'wallet' && (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <div className="flex items-center gap-2 text-zinc-400 text-[11px]">
                <User className="h-3.5 w-3.5" /> Anonimowy profil
              </div>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  type="text"
                  value={aliasDraft || market.alias}
                  onChange={(e) => setAliasDraft(e.target.value)}
                  className="flex-1 rounded border border-zinc-700 bg-black px-2 py-1 text-xs"
                  maxLength={24}
                />
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSave(updateAnonAlias(save, aliasDraft || market.alias));
                    setNotice('Zaktualizowano pseudonim.');
                  }}
                  className="rounded border border-zinc-600 bg-zinc-800 px-2.5 py-1 text-[11px] font-bold"
                >
                  Zapisz
                </button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px]">
                <div className="rounded bg-black/50 p-1.5">
                  <div className="font-mono font-bold text-zinc-100">{market.completedOrders}</div>
                  <div className="text-zinc-500">Odebrane</div>
                </div>
                <div className="rounded bg-black/50 p-1.5">
                  <div className="font-mono font-bold text-amber-400">{market.lostOrders}</div>
                  <div className="text-zinc-500">Zagubione</div>
                </div>
                <div className="rounded bg-black/50 p-1.5">
                  <div className="font-mono font-bold text-rose-400">{market.interceptedOrders}</div>
                  <div className="text-zinc-500">Zajęte</div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Saldo portfela sieciowego:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {Math.round(market.walletBalancePln)} zł
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-500">Konto bankowe (gra):</span>
                <span className="font-mono text-zinc-300">{Math.round(save.bankBalance || 0)} zł</span>
              </div>
              <input
                type="number"
                min={50}
                step={50}
                value={walletInput}
                onChange={(e) => setWalletInput(e.target.value)}
                className="w-full rounded border border-zinc-700 bg-black px-2 py-1.5 font-mono text-xs"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const res = topUpAnonWallet(save, Number(walletInput) || 0);
                    onUpdateSave(res.nextState);
                    setNotice(res.message);
                  }}
                  className="rounded-md bg-emerald-700 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-600"
                >
                  Doładuj
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = withdrawAnonWallet(save, Number(walletInput) || 0);
                    onUpdateSave(res.nextState);
                    setNotice(res.message);
                  }}
                  className="rounded-md border border-zinc-600 bg-zinc-800 py-1.5 text-[11px] font-bold text-zinc-100 hover:bg-zinc-700"
                >
                  Wypłać (-4%)
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'alerts' && (
          <div className="space-y-1.5">
            {market.notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-lg border p-2 ${
                  n.tone === 'danger'
                    ? 'border-rose-700/60 bg-rose-950/30 text-rose-200'
                    : n.tone === 'warning'
                      ? 'border-amber-700/60 bg-amber-950/30 text-amber-200'
                      : n.tone === 'success'
                        ? 'border-emerald-700/60 bg-emerald-950/30 text-emerald-200'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>{n.title}</span>
                  <span className="font-mono text-[9px] opacity-70">{n.date}</span>
                </div>
                <p className="mt-0.5 text-[10px] opacity-90">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
