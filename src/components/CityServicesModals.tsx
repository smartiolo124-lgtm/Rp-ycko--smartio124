import React, { useState } from 'react';
import { formatPLN } from '../game/catalog';
import {
  buyMegaGymMembership,
  eatAtCityRestaurant,
  getFitnessLevel,
  getLegalState,
  hangoutWithCityFriends,
  HospitalServiceId,
  isMegaGymMembershipActive,
  MEGA_GYM_MEMBERSHIP_PRICE,
  MEGA_GYM_WORKOUTS,
  payCourtFine,
  resolvePoliceArrest,
  trainAtMegaGym,
  useHospitalService,
} from '../game/engine';
import type { FriendHangoutSpotSpec } from '../game/liveWorld';
import type { PoliceTheftKind, SaveGame } from '../game/types';
import { formatTimeMinutesClock, submitPoliceTheftReport } from '../game/vehicleTheftSystem';

export type RestaurantKind =
  | 'restaurant_bistro'
  | 'restaurant_pizzeria'
  | 'restaurant_vip'
  | 'village_inn';

interface DishSpec {
  id: string;
  name: string;
  icon: string;
  desc: string;
  price: number;
  energy: number;
  rest: number;
  happiness: number;
  stressDelta: number;
  durationMin: number;
}

const RESTAURANT_MENUS: Record<
  RestaurantKind,
  {
    title: string;
    subtitle: string;
    accentClass: string;
    dishes: DishSpec[];
  }
> = {
  restaurant_bistro: {
    title: '🍲 Bistro „Smak Osiedla”',
    subtitle: 'Bulwar Południowy · Domowe obiady i świeże pierogi',
    accentClass: 'border-amber-500/50',
    dishes: [
      {
        id: 'pierogi',
        name: 'Pierogi ruskie ze skwarkami (12 szt.)',
        icon: '🥟',
        desc: 'Gorący domowy klasyk prosto z kuchni.',
        price: 34,
        energy: 28,
        rest: 12,
        happiness: 10,
        stressDelta: -8,
        durationMin: 35,
      },
      {
        id: 'schabowy',
        name: 'Kotlet schabowy + ziemniaki + mizeria',
        icon: '🍖',
        desc: 'Solidny obiad, który stawia na nogi po ciężkim dniu.',
        price: 46,
        energy: 42,
        rest: 18,
        happiness: 14,
        stressDelta: -10,
        durationMin: 45,
      },
      {
        id: 'zurek',
        name: 'Żurek staropolski w chlebie + kompot',
        icon: '🥣',
        desc: 'Rozgrzewająca zupa z białą kiełbasą i jajkiem.',
        price: 38,
        energy: 32,
        rest: 15,
        happiness: 11,
        stressDelta: -9,
        durationMin: 35,
      },
      {
        id: 'zestaw_dnia',
        name: 'Pełny Zestaw Dnia (Zupa + Drugie + Deser)',
        icon: '🍽️',
        desc: 'Najbardziej sycący zestaw w całym Bistro.',
        price: 68,
        energy: 60,
        rest: 26,
        happiness: 18,
        stressDelta: -14,
        durationMin: 60,
      },
    ],
  },
  restaurant_pizzeria: {
    title: '🍕 Trattoria „Bella Napoli”',
    subtitle: 'Aleja Szpitalna · Pizza z pieca opalanego drewnem i włoskie makarony',
    accentClass: 'border-orange-500/50',
    dishes: [
      {
        id: 'margherita',
        name: 'Pizza Margherita Napoletana',
        icon: '🍕',
        desc: 'San Marzano, mozzarella di bufala, świeża bazylia.',
        price: 48,
        energy: 36,
        rest: 14,
        happiness: 14,
        stressDelta: -10,
        durationMin: 40,
      },
      {
        id: 'carbonara',
        name: 'Spaghetti alla Carbonara z guanciale',
        icon: '🍝',
        desc: 'Prawdziwy włoski przepis z pecorino romano.',
        price: 58,
        energy: 44,
        rest: 18,
        happiness: 16,
        stressDelta: -12,
        durationMin: 45,
      },
      {
        id: 'diavola',
        name: 'Pizza Diavola + Tiramisu + Espresso',
        icon: '🌶️',
        desc: 'Pikantne salami, deser tiramisu i podwójne espresso.',
        price: 89,
        energy: 65,
        rest: 22,
        happiness: 22,
        stressDelta: -16,
        durationMin: 55,
      },
      {
        id: 'uczta_wloska',
        name: 'Uczta Włoska dla Smakosza (Antipasti + Pizza + Deser)',
        icon: '🍷',
        desc: 'Pełna włoska biesiada na słonecznym tarasie.',
        price: 145,
        energy: 82,
        rest: 32,
        happiness: 28,
        stressDelta: -22,
        durationMin: 75,
      },
    ],
  },
  restaurant_vip: {
    title: '🍽️ Restauracja „La Perla 5★” Fine Dining',
    subtitle: 'Aleja Szpitalna · Kuchnia autorska, steki Wagyu i owoce morza',
    accentClass: 'border-amber-400/70',
    dishes: [
      {
        id: 'tatar_trufla',
        name: 'Tatar z polędwicy z czarną truflą',
        icon: '🥩',
        desc: 'Wykwintna przystawka serwowana przez szefa kuchni.',
        price: 180,
        energy: 45,
        rest: 24,
        happiness: 24,
        stressDelta: -20,
        durationMin: 50,
      },
      {
        id: 'homar',
        name: 'Homar z masłem ziołowym i szampanem bezalkoholowym',
        icon: '🦞',
        desc: 'Świeże owoce morza prosto z dzisiejszej dostawy.',
        price: 420,
        energy: 75,
        rest: 38,
        happiness: 35,
        stressDelta: -30,
        durationMin: 75,
      },
      {
        id: 'wagyu',
        name: 'Stek Wagyu A5 Kobe z puree truflowym',
        icon: '🔥',
        desc: 'Najwyższa klasa mięsa na świecie — czysta przyjemność.',
        price: 890,
        energy: 95,
        rest: 55,
        happiness: 48,
        stressDelta: -42,
        durationMin: 90,
      },
      {
        id: 'degustacja_vip',
        name: 'Menu Degustacyjne 7-daniowe „Złota Perła VIP”',
        icon: '👑',
        desc: 'Pełne doświadczenie fine dining z prywatną obsługą sommeliera.',
        price: 1650,
        energy: 100,
        rest: 70,
        happiness: 65,
        stressDelta: -58,
        durationMin: 120,
      },
    ],
  },
  village_inn: {
    title: '🍖 Karczma Wiejska „Pod Dębem”',
    subtitle: 'Wieś Lipowa · Swojska kuchnia z pieca, świeże plony i chleb ze smalcem',
    accentClass: 'border-emerald-500/50',
    dishes: [
      {
        id: 'chleb_smalec',
        name: 'Chleb wiejski ze smalcem, skwarkami i ogórkiem kiszonym',
        icon: '🥖',
        desc: 'Przystawka prosto ze spiżarni sołtysa.',
        price: 24,
        energy: 26,
        rest: 14,
        happiness: 12,
        stressDelta: -10,
        durationMin: 25,
      },
      {
        id: 'pierogi_jagody',
        name: 'Pierogi z leśnymi jagodami i słodką śmietaną',
        icon: '🫐',
        desc: 'Ręcznie lepione na miejscu z lokalnych owoców.',
        price: 38,
        energy: 36,
        rest: 20,
        happiness: 18,
        stressDelta: -15,
        durationMin: 40,
      },
      {
        id: 'golonka_wiejska',
        name: 'Golonka z pieca chlebowego + zasmażana kapusta',
        icon: '🍖',
        desc: 'Konkretny wiejski specjał po długiej trasie.',
        price: 62,
        energy: 64,
        rest: 30,
        happiness: 24,
        stressDelta: -20,
        durationMin: 60,
      },
      {
        id: 'uczta_gospodarza',
        name: 'Koryto Gospodarza „Lipowa Biesiada”',
        icon: '🌾',
        desc: 'Żurek na zakwasie, pieczone żeberka, kluski śląskie i kompot z sadu.',
        price: 98,
        energy: 88,
        rest: 42,
        happiness: 34,
        stressDelta: -28,
        durationMin: 80,
      },
    ],
  },
};

export const RestaurantModal: React.FC<{
  kind: RestaurantKind;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}> = ({ kind, save, onUpdateSave, onToast, onClose }) => {
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const menu = RESTAURANT_MENUS[kind];
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const avail = payMethod === 'cash' ? cashBal : bankBal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xl rounded-2xl border ${menu.accentClass} bg-slate-950 text-slate-100 p-5 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-black text-white">{menu.title}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{menu.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Zamknij
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/90 border border-slate-800 p-2.5 text-xs">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPayMethod('bank')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                payMethod === 'bank' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              💳 Karta ({formatPLN(bankBal)})
            </button>
            <button
              type="button"
              onClick={() => setPayMethod('cash')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                payMethod === 'cash' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              💵 Gotówka ({formatPLN(cashBal)})
            </button>
          </div>
          <span className="text-slate-400 font-mono">
            Energia: {Math.round(save.energy ?? 80)}%
          </span>
        </div>

        <div className="space-y-2.5">
          {menu.dishes.map((dish) => {
            const canAfford = avail >= dish.price;
            return (
              <div
                key={dish.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="font-bold text-sm text-white">
                    {dish.icon} {dish.name}
                  </div>
                  <p className="text-xs text-slate-400">{dish.desc}</p>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="rounded bg-emerald-500/20 text-emerald-300 px-2 py-0.5">
                      ⚡ Energia +{dish.energy}%
                    </span>
                    <span className="rounded bg-sky-500/20 text-sky-300 px-2 py-0.5">
                      😌 Wypoczynek +{dish.rest}%
                    </span>
                    <span className="rounded bg-amber-500/20 text-amber-300 px-2 py-0.5">
                      ✨ Szczęście +{dish.happiness}%
                    </span>
                    <span className="rounded bg-purple-500/20 text-purple-300 px-2 py-0.5">
                      🧘 Stres {dish.stressDelta}%
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    const res = eatAtCityRestaurant(
                      save,
                      menu.title,
                      dish.name,
                      dish.price,
                      {
                        energy: dish.energy,
                        rest: dish.rest,
                        happiness: dish.happiness,
                        stressDelta: dish.stressDelta,
                        durationMin: dish.durationMin,
                      },
                      payMethod
                    );
                    if (res.error) {
                      onToast('err', res.error);
                    } else {
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message || 'Smacznego!');
                    }
                  }}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs font-black transition-colors ${
                    canAfford
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  Zamów ({formatPLN(dish.price)})
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const HospitalModal: React.FC<{
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}> = ({ save, onUpdateSave, onToast, onClose }) => {
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const avail = payMethod === 'cash' ? cashBal : bankBal;

  const services: Array<{
    id: HospitalServiceId;
    title: string;
    cost: number;
    timeLabel: string;
    desc: string;
    badges: string[];
  }> = [
    {
      id: 'nfz_free',
      title: '🏥 Przyjęcie na SOR (NFZ — Bezpłatnie)',
      cost: 0,
      timeLabel: '2.5h w kolejce',
      desc: 'Podstawowa opieka medyczna finansowana z NFZ. Wymaga poczekania na izbie przyjęć.',
      badges: ['⚡ Energia +38%', '😌 Wypoczynek +32%', '🧘 Stres -16%'],
    },
    {
      id: 'checkup',
      title: '🩺 Prywatna Konsultacja + Witaminy',
      cost: 280,
      timeLabel: '45 min',
      desc: 'Szybkie badanie bez kolejki, elektrolity i natychmiastowe wytrzeźwienie z alkoholu.',
      badges: ['⚡ Energia +55%', '🧘 Stres -28%', '💧 Trzeźwość 100%'],
    },
    {
      id: 'private_iv',
      title: '💉 Kroplówka Regeneracyjna VIP + Tlen',
      cost: 750,
      timeLabel: '60 min',
      desc: 'Pełna regeneracja sił witalnych, tlenoterapia hiperbaryczna i zbijanie wysokiego stresu.',
      badges: ['⚡ Energia 100%', '😌 Wypoczynek 100%', '🧘 Stres -55%', '💧 Trzeźwość 100%'],
    },
    {
      id: 'detox',
      title: '🧪 Pełny Detoks Kliniczny & Terapia',
      cost: 1950,
      timeLabel: '4 godz.',
      desc: 'Oczyszczenie organizmu ze środków odurzających, likwidacja zjazdu i mocne obniżenie uzależnienia.',
      badges: ['⚡ Energia 100%', '🧘 Stres -70%', '🛡️ Usuwa zjazd & obniża uzależnienie'],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-rose-500/60 bg-slate-950 text-slate-100 p-5 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-black text-white">🏥 Szpital Miejski & SOR 24/7</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Aleja Szpitalna · Opieka medyczna, regeneracja i klinika detoksu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Zamknij
          </button>
        </div>

        {/* Status zdrowia gracza */}
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-2">
            <div className="text-[10px] text-slate-400">Energia</div>
            <div className="font-mono font-black text-emerald-400">{Math.round(save.energy ?? 80)}%</div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-2">
            <div className="text-[10px] text-slate-400">Wypoczynek</div>
            <div className="font-mono font-black text-sky-400">{Math.round(save.restLevel ?? 80)}%</div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-2">
            <div className="text-[10px] text-slate-400">Stres</div>
            <div className="font-mono font-black text-amber-400">{Math.round(save.stress ?? 0)}%</div>
          </div>
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-2">
            <div className="text-[10px] text-slate-400">Alkohol</div>
            <div className="font-mono font-black text-purple-400">{Math.round(save.intoxicationLevel ?? 0)}%</div>
          </div>
        </div>

        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setPayMethod('bank')}
            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
              payMethod === 'bank' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            💳 Karta ({formatPLN(bankBal)})
          </button>
          <button
            type="button"
            onClick={() => setPayMethod('cash')}
            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
              payMethod === 'cash' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            💵 Gotówka ({formatPLN(cashBal)})
          </button>
        </div>

        <div className="space-y-2.5">
          {services.map((svc) => {
            const canAfford = svc.cost === 0 || avail >= svc.cost;
            return (
              <div
                key={svc.id}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-white">{svc.title}</span>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                      ⏱️ {svc.timeLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{svc.desc}</p>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    {svc.badges.map((b) => (
                      <span key={b} className="rounded bg-rose-500/15 text-rose-200 px-2 py-0.5">
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    const res = useHospitalService(save, svc.id, payMethod);
                    if (res.error) {
                      onToast('err', res.error);
                    } else {
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message || 'Zakończono wizytę w szpitalu.');
                    }
                  }}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs font-black transition-colors ${
                    canAfford
                      ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {svc.cost === 0 ? 'Wejdź (NFZ 0 zł)' : `Skorzystaj (${formatPLN(svc.cost)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const PoliceStationModal: React.FC<{
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}> = ({ save, onUpdateSave, onToast, onClose }) => {
  const [activeTab, setActiveTab] = useState<'kartoteka' | 'kradziez'>('kartoteka');
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const [confirmSurrender, setConfirmSurrender] = useState(false);

  const reportableVehicles = [
    ...(save.ownedCars || [])
      .filter((c) => c.vehicleStatus === 'skradziony' || Boolean(c.lastContentsTheft))
      .map((c) => ({
        vehicleId: c.id,
        label: `${c.config.brand} ${c.config.modelName} (${c.plateNumber})${c.vehicleStatus === 'skradziony' ? ' — SKRADZIONY' : ' — Kradzież zawartości'}`,
        kind: (c.vehicleStatus === 'skradziony'
          ? 'caly_pojazd'
          : c.lastContentsTheft && c.lastContentsTheft.stolenCash > 0 && c.lastContentsTheft.stolenItemsSummary.length > 0
            ? 'zawartosc_i_gotowka'
            : c.lastContentsTheft && c.lastContentsTheft.stolenCash > 0
              ? 'gotowka_ze_schowka'
              : 'przedmioty_z_bagaznika') as PoliceTheftKind,
        brand: c.config.brand,
        model: c.config.modelName,
        plateNumber: c.plateNumber,
        color: c.colorName || 'Czarny',
        location: c.stolenLocation || c.lastContentsTheft?.location || c.parkedAtZoneLabel || 'Miasto',
        approxTime:
          typeof c.stolenTimeMinutes === 'number'
            ? formatTimeMinutesClock(c.stolenTimeMinutes)
            : c.lastContentsTheft
              ? formatTimeMinutesClock(c.lastContentsTheft.timeMinutes)
              : formatTimeMinutesClock(save.currentTimeMinutes),
        itemsDesc:
          c.vehicleStatus === 'skradziony'
            ? [
                c.lastContentsTheft ? '' : 'Cały pojazd',
                c.stashedCash ? `Gotówka w schowku: ${formatPLN(c.stashedCash)}` : '',
                c.trunkItems?.length ? `Przedmioty w bagażniku (${c.trunkItems.length} poz.)` : '',
              ]
                .filter(Boolean)
                .join(', ')
            : [
                c.lastContentsTheft?.stolenCash ? `Gotówka: ${formatPLN(c.lastContentsTheft.stolenCash)}` : '',
                c.lastContentsTheft?.stolenItemsSummary?.join(', ') || '',
              ]
                .filter(Boolean)
                .join('; '),
      })),
    ...(save.familyProfile?.parentsVehicles || [])
      .filter((pv) => pv.vehicleStatus === 'skradziony')
      .map((pv) => ({
        vehicleId: pv.id,
        label: `[Rodzice] ${pv.brand} ${pv.modelName} (${pv.plateNumber}) — SKRADZIONY`,
        kind: 'caly_pojazd' as PoliceTheftKind,
        brand: pv.brand,
        model: pv.modelName,
        plateNumber: pv.plateNumber,
        color: pv.colorName || 'Srebrny',
        location: pv.stolenLocation || 'Miasto',
        approxTime: formatTimeMinutesClock(save.currentTimeMinutes),
        itemsDesc: 'Pojazd rodziców skradziony z postoju',
      })),
  ];

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(reportableVehicles[0]?.vehicleId || '');
  const [theftKind, setTheftKind] = useState<PoliceTheftKind>(reportableVehicles[0]?.kind || 'caly_pojazd');
  const [brandInput, setBrandInput] = useState<string>(reportableVehicles[0]?.brand || '');
  const [modelInput, setModelInput] = useState<string>(reportableVehicles[0]?.model || '');
  const [plateInput, setPlateInput] = useState<string>(reportableVehicles[0]?.plateNumber || '');
  const [colorInput, setColorInput] = useState<string>(reportableVehicles[0]?.color || '');
  const [locationInput, setLocationInput] = useState<string>(reportableVehicles[0]?.location || '');
  const [timeInput, setTimeInput] = useState<string>(reportableVehicles[0]?.approxTime || formatTimeMinutesClock(save.currentTimeMinutes));
  const [itemsInput, setItemsInput] = useState<string>(reportableVehicles[0]?.itemsDesc || '');

  const applyAutofillVehicle = (vehId: string) => {
    setSelectedVehicleId(vehId);
    const match = reportableVehicles.find((v) => v.vehicleId === vehId);
    if (match) {
      setTheftKind(match.kind);
      setBrandInput(match.brand);
      setModelInput(match.model);
      setPlateInput(match.plateNumber);
      setColorInput(match.color);
      setLocationInput(match.location);
      setTimeInput(match.approxTime);
      setItemsInput(match.itemsDesc);
    }
  };

  const legal = getLegalState(save);
  const unpaidFines = (legal.courtFines || []).filter((f) => !f.paid);
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const theftReports = save.policeTheftReports || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-sky-500/60 bg-slate-950 text-slate-100 p-5 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-black text-white">🚔 Komenda Miejska Policji</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Aleja Szpitalna · Kartoteka policyjna, opłacanie mandatów i zgłoszenia kradzieży
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Zamknij
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('kartoteka')}
            className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer transition-colors ${
              activeTab === 'kartoteka'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            📋 Kartoteka i mandaty
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kradziez')}
            className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer transition-colors ${
              activeTab === 'kradziez'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
            }`}
          >
            🚨 Zgłoś kradzież ({theftReports.length})
          </button>
        </div>

        {activeTab === 'kartoteka' ? (
          <>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-slate-400 uppercase font-bold">Twój status w bazie KSIP</div>
                  <div
                    className={`text-base font-black mt-0.5 ${
                      legal.status === 'POSZUKIWANY' || legal.status === 'SKAZANY'
                        ? 'text-rose-400'
                        : legal.status === 'PODEJRZANY' || legal.status === 'GRZYWNA_DO_ZAPLATY'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {legal.status === 'POSZUKIWANY'
                      ? '🚨 POSZUKIWANY LISTEM GOŃCZYM'
                      : legal.status === 'SKAZANY'
                        ? '⚖️ SKAZANY PRAWOMOCNYM WYROKIEM'
                        : legal.status === 'PODEJRZANY'
                          ? '⚠️ PODEJRZANY W POSTĘPOWANIU'
                          : legal.status === 'GRZYWNA_DO_ZAPLATY'
                            ? '💳 ZALEGŁA GRZYWNA DO ZAPŁATY'
                            : '✅ CZYSTA KARTOTEKA'}
                  </div>
                </div>
                {legal.status === 'POSZUKIWANY' && !confirmSurrender && (
                  <button
                    type="button"
                    onClick={() => setConfirmSurrender(true)}
                    className="rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 py-2 text-xs font-black text-white cursor-pointer shrink-0"
                  >
                    🏢 Zgłoś się dobrowolnie
                  </button>
                )}
              </div>

              {legal.status === 'POSZUKIWANY' && confirmSurrender && (
                <div className="rounded-xl border border-sky-500/50 bg-sky-950/40 p-3 space-y-2.5 text-xs">
                  <p className="font-bold text-sky-200">
                    Potwierdzenie dobrowolnego stawiennictwa na Komendzie Policji
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Złożysz wyjaśnienia bez zatrzymania siłą — list gończy zostanie zdjęty, zachowasz gotówkę z portfela, a w aktach mSĄD pojawi się okoliczność łagodząca (+35% szansy na ugodę i złagodzenie wyroku).
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const arrest = resolvePoliceArrest(save, 'surrender', 'station');
                        onUpdateSave(arrest.nextState);
                        onToast('ok', arrest.message);
                        onClose();
                      }}
                      className="rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-black text-white cursor-pointer"
                    >
                      Potwierdź i złóż wyjaśnienia
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmSurrender(false)}
                      className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Anuluj
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-3 text-xs text-emerald-200">
              🕶️ <strong>Wskazówka miejska:</strong> Jeśli jesteś poszukiwany przez patrol na ulicach,
              możesz schować się w jednym z <strong>8 ciemnych zaułków</strong> oznaczonych na mapie —
              radiowozy nie widzą Cię, gdy ukrywasz się w zaułku.
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-sky-300">
                  Nieopłacone mandaty i grzywny ({unpaidFines.length})
                </h4>
                <div className="flex gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPayMethod('bank')}
                    className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                      payMethod === 'bank' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    💳 Bank ({formatPLN(bankBal)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMethod('cash')}
                    className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                      payMethod === 'cash' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    💵 Gotówka ({formatPLN(cashBal)})
                  </button>
                </div>
              </div>

              {unpaidFines.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
                  Brak nieopłaconych grzywien i mandatów do uregulowania.
                </div>
              ) : (
                unpaidFines.map((fine) => (
                  <div
                    key={fine.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{fine.reason}</div>
                      <div className="text-[11px] text-slate-400">
                        Termin płatności: {fine.dueDate}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = payCourtFine(save, fine.id, payMethod);
                        if (res.error) {
                          onToast('err', res.error);
                        } else {
                          onUpdateSave(res.nextState);
                          onToast('ok', res.message || 'Opłacono grzywnę na komendzie.');
                        }
                      }}
                      className="shrink-0 rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
                    >
                      Opłać ({formatPLN(fine.amount)})
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3">
              <div className="text-xs font-black text-rose-300 uppercase tracking-wider">
                Formularz przyjęcia zawiadomienia o kradzieży
              </div>

              {reportableVehicles.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Wykryte zdarzenia do zgłoszenia (auto-uzupełnianie)
                  </label>
                  <select
                    value={selectedVehicleId}
                    onChange={(e) => applyAutofillVehicle(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  >
                    <option value="">-- Wpisz dane ręcznie --</option>
                    {reportableVehicles.map((rv) => (
                      <option key={rv.vehicleId} value={rv.vehicleId}>
                        {rv.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Rodzaj kradzieży</label>
                  <select
                    value={theftKind}
                    onChange={(e) => setTheftKind(e.target.value as PoliceTheftKind)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  >
                    <option value="caly_pojazd">Kradzież całego pojazdu</option>
                    <option value="zawartosc_i_gotowka">Kradzież gotówki i przedmiotów</option>
                    <option value="gotowka_ze_schowka">Kradzież gotówki ze schowka</option>
                    <option value="przedmioty_z_bagaznika">Kradzież przedmiotów z bagażnika</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Nr rejestracyjny</label>
                  <input
                    type="text"
                    value={plateInput}
                    onChange={(e) => setPlateInput(e.target.value)}
                    placeholder="np. WA 4829K"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Marka</label>
                  <input
                    type="text"
                    value={brandInput}
                    onChange={(e) => setBrandInput(e.target.value)}
                    placeholder="np. Volkswagen"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Model</label>
                  <input
                    type="text"
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                    placeholder="np. Passat"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Kolor</label>
                  <input
                    type="text"
                    value={colorInput}
                    onChange={(e) => setColorInput(e.target.value)}
                    placeholder="np. Srebrny"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Przybliżony czas</label>
                  <input
                    type="text"
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    placeholder="np. 23:40"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="text-xs">
                <label className="block text-[11px] text-slate-400 mb-1">Miejsce zdarzenia</label>
                <input
                  type="text"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  placeholder="np. Parking przy ul. Głównej"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="text-xs">
                <label className="block text-[11px] text-slate-400 mb-1">
                  Opis skradzionych rzeczy / gotówki / okoliczności
                </label>
                <textarea
                  rows={2}
                  value={itemsInput}
                  onChange={(e) => setItemsInput(e.target.value)}
                  placeholder="Opisz skradziony pojazd, gotówkę ze schowka lub rzeczy z bagażnika..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  const res = submitPoliceTheftReport(save, {
                    reportChannel: 'komisariat',
                    theftKind,
                    vehicleId: selectedVehicleId || undefined,
                    brand: brandInput,
                    model: modelInput,
                    plateNumber: plateInput,
                    color: colorInput,
                    location: locationInput,
                    approxTime: timeInput,
                    stolenItemsDescription: itemsInput,
                  });
                  if (res.error) {
                    onToast('err', res.error);
                    return;
                  }
                  onUpdateSave(res.nextState);
                  onToast('ok', res.message || 'Złożono zawiadomienie o kradzieży.');
                }}
                className="w-full min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-black text-white cursor-pointer"
              >
                Złóż zawiadomienie na Komendzie
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Twoje zgłoszenia kradzieży ({theftReports.length})
              </h4>
              {theftReports.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
                  Brak zarejestrowanych spraw o kradzież.
                </div>
              ) : (
                theftReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-black text-sky-300">{rep.caseNumber}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          rep.status === 'odnaleziono'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : rep.status === 'nieodnaleziono'
                              ? 'bg-slate-700 text-slate-300'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {rep.status === 'przyjete'
                          ? 'Przyjęte'
                          : rep.status === 'w_toku'
                            ? 'Dochodzenie w toku'
                            : rep.status === 'odnaleziono'
                              ? 'Odnaleziono'
                              : 'Umorzono (nie odnaleziono)'}
                      </span>
                    </div>
                    <div className="font-bold text-white">
                      {rep.brand} {rep.model} ({rep.plateNumber}) · {rep.color}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {rep.location} · {rep.reportedDate} {rep.approxTime}
                    </div>
                    {rep.stolenItemsDescription && (
                      <div className="text-[11px] text-slate-300">
                        Skradziono: {rep.stolenItemsDescription}
                      </div>
                    )}
                    {rep.policeNote && (
                      <div className="text-[10px] text-slate-400 italic">{rep.policeNote}</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const FriendHangoutModal: React.FC<{
  spot: FriendHangoutSpotSpec;
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}> = ({ spot, save, onUpdateSave, onToast, onClose }) => {
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const avail = payMethod === 'cash' ? cashBal : bankBal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-emerald-500/60 bg-slate-950 text-slate-100 p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-black text-white">👥 {spot.name}</h3>
            <p className="text-xs text-emerald-300 mt-0.5">
              Spotkanie ze znajomymi na mieście
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Zamknij
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {spot.friends.map((fr) => (
            <div key={fr.name} className="rounded-xl bg-slate-900 border border-slate-800 p-3">
              <div className="text-xs font-black text-white">{fr.name}</div>
              <div className="text-[10px] text-slate-400">{fr.role}</div>
              <p className="text-xs text-emerald-200 italic mt-1.5">{fr.quote}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setPayMethod('bank')}
            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
              payMethod === 'bank' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            💳 Karta ({formatPLN(bankBal)})
          </button>
          <button
            type="button"
            onClick={() => setPayMethod('cash')}
            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
              payMethod === 'cash' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            💵 Gotówka ({formatPLN(cashBal)})
          </button>
        </div>

        <div className="space-y-2.5">
          {spot.activities.map((act) => {
            const canAfford = act.costPLN === 0 || avail >= act.costPLN;
            return (
              <div
                key={act.id}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-xs font-bold text-white">{act.label}</div>
                  <p className="text-[11px] text-slate-400">{act.description}</p>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="rounded bg-amber-500/20 text-amber-300 px-2 py-0.5">
                      ✨ Szczęście +{act.happinessGain}%
                    </span>
                    <span className="rounded bg-sky-500/20 text-sky-300 px-2 py-0.5">
                      😌 Wypoczynek +{act.restGain}%
                    </span>
                    <span className="rounded bg-emerald-500/20 text-emerald-300 px-2 py-0.5">
                      ⏱️ {act.durationMin} min
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => {
                    const res = hangoutWithCityFriends(
                      save,
                      spot.name,
                      act.description,
                      act.costPLN,
                      {
                        durationMin: act.durationMin,
                        happinessGain: act.happinessGain,
                        restGain: act.restGain,
                        knowledgeGain: act.knowledgeGain,
                      },
                      payMethod
                    );
                    if (res.error) {
                      onToast('err', res.error);
                    } else {
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message || 'Świetny czas ze znajomymi!');
                      onClose();
                    }
                  }}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs font-black ${
                    canAfford
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {act.costPLN === 0 ? 'Spędź czas (0 zł)' : `Wybierz (${formatPLN(act.costPLN)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MegaGymModal: React.FC<{
  save: SaveGame;
  onUpdateSave: (next: SaveGame) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
  onClose: () => void;
}> = ({ save, onUpdateSave, onToast, onClose }) => {
  const [payMethod, setPayMethod] = useState<'bank' | 'cash'>('bank');
  const bankBal = typeof save.bankBalance === 'number' ? save.bankBalance : save.balance;
  const cashBal = save.cashBalance ?? 0;
  const avail = payMethod === 'cash' ? cashBal : bankBal;
  const fitness = getFitnessLevel(save);
  const hasPass = isMegaGymMembershipActive(save);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-amber-500/50 bg-slate-950 text-slate-100 p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-lg font-black text-white">
              🏋️ Titan Mega Gym 24/7 — Arena Fitness & SPA
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Brama wschodnia miasta · Hala Cardio, Wolne Ciężary, Oktagon MMA, Sauna & FitBar
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Zamknij
          </button>
        </div>

        {/* Forma + Energia + Karnet */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-amber-300">💪 Forma Fizyczna</span>
              <span className="font-mono text-white">{fitness}% / 100%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                style={{ width: `${fitness}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>⚡ Energia: {Math.round(save.energy ?? 80)}%</span>
              <span>🧘 Stres: {Math.round(save.stress ?? 0)}%</span>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 flex flex-col justify-between gap-2">
            <div className="text-xs">
              <div className="font-black text-emerald-300">
                {hasPass
                  ? `✅ Karnet 30-dniowy aktywny (do ${save.gymMembershipUntilDate})`
                  : '🪪 Karnet Open 30 dni (Cardio, Siłownia, Ring = 0 zł)'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {hasPass
                  ? 'Możesz przedłużyć ważność o kolejne 30 dni w dowolnym momencie.'
                  : 'Oszczędzasz na każdym treningu i dostajesz zniżki na Trenera VIP i Saunę.'}
              </div>
            </div>
            <button
              type="button"
              disabled={avail < MEGA_GYM_MEMBERSHIP_PRICE}
              onClick={() => {
                const res = buyMegaGymMembership(save, payMethod);
                if (res.error) onToast('err', res.error);
                else {
                  onUpdateSave(res.nextState);
                  onToast('ok', res.message || 'Karnet aktywowany!');
                }
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-black ${
                avail >= MEGA_GYM_MEMBERSHIP_PRICE
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {hasPass
                ? `Przedłuż Karnet +30 dni (${formatPLN(MEGA_GYM_MEMBERSHIP_PRICE)})`
                : `Kup Karnet 30 dni (${formatPLN(MEGA_GYM_MEMBERSHIP_PRICE)})`}
            </button>
          </div>
        </div>

        {/* Metoda płatności */}
        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/90 border border-slate-800 p-2.5 text-xs">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPayMethod('bank')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                payMethod === 'bank' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              💳 Karta ({formatPLN(bankBal)})
            </button>
            <button
              type="button"
              onClick={() => setPayMethod('cash')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                payMethod === 'cash' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              💵 Gotówka ({formatPLN(cashBal)})
            </button>
          </div>
          <button
            type="button"
            disabled={avail < 25}
            onClick={() => {
              const res = eatAtCityRestaurant(
                save,
                'FitBar — Titan Mega Gym',
                'Szejk Białkowy + Izotonik',
                25,
                { energy: 26, rest: 10, happiness: 8, stressDelta: -6, durationMin: 15 },
                payMethod
              );
              if (res.error) onToast('err', res.error);
              else {
                onUpdateSave(res.nextState);
                onToast('ok', res.message || 'Energia uzupełniona!');
              }
            }}
            className={`px-3 py-1.5 rounded-lg font-black ${
              avail >= 25
                ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            🥤 FitBar: Szejk +26% Energii (25 zł)
          </button>
        </div>

        {/* Strefy treningowe */}
        <div className="space-y-2.5">
          {MEGA_GYM_WORKOUTS.map((w) => {
            const price = hasPass ? w.memberPrice : w.singlePrice;
            const canAfford = price === 0 || avail >= price;
            const hasEnergy = (save.energy ?? 80) >= w.minEnergyRequired;
            const disabled = !canAfford || !hasEnergy;
            return (
              <div
                key={w.id}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="font-bold text-sm text-white">
                    {w.icon} {w.name}
                  </div>
                  <p className="text-xs text-slate-400">{w.desc}</p>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="rounded bg-amber-500/20 text-amber-300 px-2 py-0.5">
                      💪 Forma +{w.fitnessGain}%
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 ${
                        w.energyDelta >= 0
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-orange-500/20 text-orange-300'
                      }`}
                    >
                      ⚡ Energia {w.energyDelta >= 0 ? `+${w.energyDelta}` : w.energyDelta}%
                    </span>
                    <span className="rounded bg-purple-500/20 text-purple-300 px-2 py-0.5">
                      🧘 Stres {w.stressDelta}%
                    </span>
                    <span className="rounded bg-sky-500/20 text-sky-300 px-2 py-0.5">
                      ✨ Szczęście +{w.happinessDelta}% · ⏱️ {w.durationMin} min
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    const res = trainAtMegaGym(save, w.id, payMethod);
                    if (res.error) onToast('err', res.error);
                    else {
                      onUpdateSave(res.nextState);
                      onToast('ok', res.message || 'Trening ukończony!');
                    }
                  }}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs font-black transition-colors ${
                    !disabled
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {!hasEnergy
                    ? `Za mało energii (<${w.minEnergyRequired}%)`
                    : price === 0
                      ? 'Trenuj (Karnet 0 zł)'
                      : `Trenuj (${formatPLN(price)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
