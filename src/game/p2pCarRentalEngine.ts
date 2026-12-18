import { addDaysISO, formatPLN } from './catalog';
import { OwnedCar } from './cars';
import {
  ActiveCarRentalOut,
  ClientDrivingStyle,
  ClientRentalInquiry,
  CompletedRentalRecord,
  P2PCarRentalState,
  PlayerCarRentalOfferConfig,
  RentalPurpose,
} from './p2pCarRentalTypes';
import { SaveGame } from './types';

export const SAMPLE_CLIENTS: Array<{
  name: string;
  emoji: string;
  rating: number;
  trips: number;
  age: number;
  style: ClientDrivingStyle;
  purposes: RentalPurpose[];
  noteTemplate: string;
}> = [
  {
    name: 'Michał Wiśniewski',
    emoji: '👨‍💼',
    rating: 4.96,
    trips: 18,
    age: 38,
    style: 'Spokojny',
    purposes: ['Delegacja biznesowa', 'Spotkania z klientami VIP'],
    noteTemplate: 'Potrzebuję eleganckiego, zadbanego auta na spotkania z kontrahentami. Gwarantuję garażowanie pod hotelem.',
  },
  {
    name: 'Karolina i Jakub',
    emoji: '👰',
    rating: 5.0,
    trips: 6,
    age: 27,
    style: 'Wzorowy',
    purposes: ['Ślub i sesja zdjęciowa'],
    noteTemplate: 'Szukamy wyjątkowego samochodu na nasz ślub oraz sesję zdjęciową w plenerze. Auto będzie prowadził profesjonalny szofer.',
  },
  {
    name: 'Serhij Melnyk',
    emoji: '🚖',
    rating: 4.92,
    trips: 34,
    age: 34,
    style: 'Spokojny',
    purposes: ['Praca na Uber / Bolt'],
    noteTemplate: 'Szukam komfortowego auta pod przewóz osób (Uber Black/Comfort). Jeżdżę bardzo płynnie i dbam o czystość wnętrza.',
  },
  {
    name: 'Bartosz Krawczyk',
    emoji: '⛰️',
    rating: 4.88,
    trips: 12,
    age: 31,
    style: 'Dynamiczny',
    purposes: ['Wyjazd weekendowy w góry', 'Wyjazd wakacyjny nad morze'],
    noteTemplate: 'Wybieram się z żoną i dziećmi na przedłużony weekend. Auto będzie jeździło głównie po autostradzie.',
  },
  {
    name: 'Agnieszka Kowalczyk',
    emoji: '🏖️',
    rating: 4.98,
    trips: 22,
    age: 42,
    style: 'Wzorowy',
    purposes: ['Wyjazd wakacyjny nad morze', 'Dojazdy do pracy'],
    noteTemplate: 'Spokojny wyjazd urlopowy z rodziną. Zawsze oddaję auto umyte i zatankowane pod korek.',
  },
  {
    name: 'Piotr Zieliński',
    emoji: '💼',
    rating: 4.9,
    trips: 15,
    age: 45,
    style: 'Spokojny',
    purposes: ['Auto zastępcze po stłuczce', 'Dojazdy do pracy'],
    noteTemplate: 'Moje prywatne auto stoi w ASO po drobnej stłuczce. Potrzebuję sprawnego wozu na czas naprawy.',
  },
  {
    name: 'Damian Szymański',
    emoji: '📦',
    rating: 4.79,
    trips: 9,
    age: 26,
    style: 'Dynamiczny',
    purposes: ['Transport paczek i kurier', 'Dojazdy do pracy'],
    noteTemplate: 'Potrzebuję auta do transportu dokumentów i zleceń kurierskich. Płacę terminowo i dbam o mechanikę.',
  },
  {
    name: 'Mateusz Borkowski',
    emoji: '🏎️',
    rating: 4.85,
    trips: 8,
    age: 29,
    style: 'Dynamiczny',
    purposes: ['Wyjazd weekendowy w góry', 'Spotkania z klientami VIP'],
    noteTemplate: 'Chcę przetestować ten model przed własnym zakupem w salonie. Zapłacę pełną stawkę bez negocjacji.',
  },
];

/**
 * Calculates fair market daily rental rate based on car specs, valuation and horse power.
 */
export function calculateSuggestedRentalRate(car: OwnedCar): {
  suggestedRatePln: number;
  minRatePln: number;
  maxRatePln: number;
  suggestedDepositPln: number;
  categoryLabel: string;
} {
  const val = Math.max(10000, car.currentValue || 35000);
  const hp = car.config?.hp || 150;

  // Base daily rate is roughly 0.28% - 0.42% of vehicle value
  let rate = Math.round((val * 0.0034) / 10) * 10;

  // Horsepower tier boost
  if (hp > 400) {
    rate = Math.round((rate * 1.35) / 10) * 10;
  } else if (hp > 250) {
    rate = Math.round((rate * 1.2) / 10) * 10;
  }

  // Clamping to realistic Polish rental rates
  rate = Math.max(80, Math.min(2800, rate));

  const minRatePln = Math.max(50, Math.round((rate * 0.65) / 10) * 10);
  const maxRatePln = Math.round((rate * 1.6) / 10) * 10;

  // Deposit: 500 - 4000 PLN depending on car value
  let deposit = Math.round((val * 0.015) / 100) * 100;
  deposit = Math.max(600, Math.min(5000, deposit));

  let categoryLabel = 'Klasa Kompakt / Miejska';
  if (val > 300000 || hp > 450) {
    categoryLabel = 'Supersamochód / Sport VIP';
  } else if (val > 140000 || hp > 280) {
    categoryLabel = 'Klasa Premium / SUV';
  } else if (val > 60000) {
    categoryLabel = 'Klasa Średnia / Biznes';
  }

  return {
    suggestedRatePln: rate,
    minRatePln,
    maxRatePln,
    suggestedDepositPln: deposit,
    categoryLabel,
  };
}

/**
 * Ensures state has an initialized P2PCarRentalState structure.
 */
export function ensureP2PRentalState(save: SaveGame): P2PCarRentalState {
  if (save.p2pCarRental) {
    return {
      offers: save.p2pCarRental.offers || {},
      inquiries: save.p2pCarRental.inquiries || [],
      activeRentals: save.p2pCarRental.activeRentals || [],
      completedHistory: save.p2pCarRental.completedHistory || [],
      totalEarningsAllTime: save.p2pCarRental.totalEarningsAllTime || 0,
    };
  }
  return {
    offers: {},
    inquiries: [],
    activeRentals: [],
    completedHistory: [],
    totalEarningsAllTime: 0,
  };
}

/**
 * Generates realistic incoming rental proposals from clients for listed cars.
 */
export function generateClientRentalInquiriesForCar(
  save: SaveGame,
  car: OwnedCar,
  offer: PlayerCarRentalOfferConfig,
  count = 2
): ClientRentalInquiry[] {
  const inquiries: ClientRentalInquiry[] = [];
  const shuffledClients = [...SAMPLE_CLIENTS].sort(() => 0.5 - Math.random());

  for (let i = 0; i < Math.min(count, shuffledClients.length); i++) {
    const client = shuffledClients[i];
    const purpose = client.purposes[Math.floor(Math.random() * client.purposes.length)];
    const durationDays = [2, 3, 4, 5, 7, 10, 14][Math.floor(Math.random() * 7)];

    // Offered price is between 90% and 105% of player's listing rate
    const priceVariance = 0.95 + Math.random() * 0.1;
    const offeredRate = Math.round((offer.dailyRatePln * priceVariance) / 5) * 5;
    const totalPayoutPln = offeredRate * durationDays;

    inquiries.push({
      id: `inq_${car.id}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      carId: car.id,
      clientName: client.name,
      clientAvatarEmoji: client.emoji,
      clientRating: client.rating,
      clientTripsCount: client.trips,
      clientAge: client.age,
      clientDrivingStyle: client.style,
      rentalPurpose: purpose,
      durationDays,
      offeredDailyRatePln: offeredRate,
      totalPayoutPln,
      depositPln: offer.depositPln,
      dateCreated: save.currentDate,
      expiresInDays: 3 + Math.floor(Math.random() * 3),
      notes: client.noteTemplate,
    });
  }

  return inquiries;
}

/**
 * Lists or updates an owned car for P2P rental.
 */
export function listCarForP2PRental(
  save: SaveGame,
  carId: string,
  params?: Partial<PlayerCarRentalOfferConfig>
): { ok: boolean; message: string; nextState: SaveGame } {
  const car = (save.ownedCars || []).find((c) => c.id === carId);
  if (!car) {
    return { ok: false, message: 'Nie znaleziono wybranego pojazdu.', nextState: save };
  }

  if (car.confiscatedByPolice) {
    return { ok: false, message: 'Samochód został skonfiskowany przez Policję i nie może być wynajmowany.', nextState: save };
  }

  if (car.isStolenUnregistered) {
    return { ok: false, message: 'Pojazd nieprzerejestrowany z dziupli nie może być legalnie oferowany na wynajem.', nextState: save };
  }

  if (car.isRental) {
    return { ok: false, message: 'Nie możesz podnajmować auta wypożyczonego z wypożyczalni.', nextState: save };
  }

  const p2p = ensureP2PRentalState(save);
  const activeRental = p2p.activeRentals.find((r) => r.carId === carId && r.status === 'active');
  if (activeRental) {
    return { ok: false, message: `To auto jest obecnie w trakcie wynajmu u klienta (${activeRental.clientName}).`, nextState: save };
  }

  const { suggestedRatePln, suggestedDepositPln } = calculateSuggestedRentalRate(car);

  const existingOffer = p2p.offers[carId];
  const newOffer: PlayerCarRentalOfferConfig = {
    carId,
    isListed: true,
    dailyRatePln: params?.dailyRatePln || existingOffer?.dailyRatePln || suggestedRatePln,
    depositPln: params?.depositPln || existingOffer?.depositPln || suggestedDepositPln,
    kmLimitPerDay: typeof params?.kmLimitPerDay === 'number' ? params.kmLimitPerDay : (existingOffer?.kmLimitPerDay ?? 250),
    minDriverAge: params?.minDriverAge || existingOffer?.minDriverAge || 18,
    minLicenseYears: params?.minLicenseYears ?? existingOffer?.minLicenseYears ?? 0,
    allowUberDelivery: params?.allowUberDelivery ?? existingOffer?.allowUberDelivery ?? true,
    listedDate: save.currentDate,
    autoAcceptVerifiedClients: params?.autoAcceptVerifiedClients ?? existingOffer?.autoAcceptVerifiedClients ?? false,
  };

  const nextOffers = { ...p2p.offers, [carId]: newOffer };

  // Remove old inquiries for this car and generate fresh inquiries
  const otherInquiries = p2p.inquiries.filter((inq) => inq.carId !== carId);
  const newInquiries = generateClientRentalInquiriesForCar(save, car, newOffer, 3);

  const updatedCar: OwnedCar = {
    ...car,
    p2pRentalOffer: newOffer,
  };

  const nextOwnedCars = (save.ownedCars || []).map((c) => (c.id === carId ? updatedCar : c));

  const nextState: SaveGame = {
    ...save,
    ownedCars: nextOwnedCars,
    p2pCarRental: {
      ...p2p,
      offers: nextOffers,
      inquiries: [...otherInquiries, ...newInquiries],
    },
  };

  return {
    ok: true,
    message: `Pojazd ${car.config.brand} ${car.config.modelName} został pomyślnie wystawiony na wynajem (${newOffer.dailyRatePln} PLN/doba)! Otrzymałeś pierwsze zapytania od klientów.`,
    nextState,
  };
}

/**
 * Updates rental offer parameters without regenerating inquiries if already listed.
 */
export function updateCarRentalOffer(
  save: SaveGame,
  carId: string,
  patch: Partial<PlayerCarRentalOfferConfig>
): { ok: boolean; message: string; nextState: SaveGame } {
  const p2p = ensureP2PRentalState(save);
  const existing = p2p.offers[carId];
  if (!existing) {
    return listCarForP2PRental(save, carId, patch);
  }

  const updatedOffer: PlayerCarRentalOfferConfig = {
    ...existing,
    ...patch,
    dailyRatePln: patch.dailyRatePln ? Math.max(40, patch.dailyRatePln) : existing.dailyRatePln,
    depositPln: patch.depositPln ? Math.max(200, patch.depositPln) : existing.depositPln,
  };

  const nextOffers = { ...p2p.offers, [carId]: updatedOffer };
  const nextOwnedCars = (save.ownedCars || []).map((c) =>
    c.id === carId ? { ...c, p2pRentalOffer: updatedOffer } : c
  );

  return {
    ok: true,
    message: 'Warunki oferty wynajmu zostały zaktualizowane.',
    nextState: {
      ...save,
      ownedCars: nextOwnedCars,
      p2pCarRental: {
        ...p2p,
        offers: nextOffers,
      },
    },
  };
}

/**
 * Delists an owned car from rental market.
 */
export function delistCarFromP2PRental(
  save: SaveGame,
  carId: string
): { ok: boolean; message: string; nextState: SaveGame } {
  const p2p = ensureP2PRentalState(save);
  const activeRental = p2p.activeRentals.find((r) => r.carId === carId && r.status === 'active');
  if (activeRental) {
    return {
      ok: false,
      message: `Nie można wycofać oferty: samochód jest obecnie w trasie u klienta (${activeRental.clientName}).`,
      nextState: save,
    };
  }

  const existingOffer = p2p.offers[carId];
  if (!existingOffer) {
    return { ok: false, message: 'Pojazd nie posiada aktywnej oferty wynajmu.', nextState: save };
  }

  const nextOffers = { ...p2p.offers };
  delete nextOffers[carId];

  const nextInquiries = p2p.inquiries.filter((inq) => inq.carId !== carId);
  const nextOwnedCars = (save.ownedCars || []).map((c) =>
    c.id === carId ? { ...c, p2pRentalOffer: undefined } : c
  );

  return {
    ok: true,
    message: 'Oferta wynajmu została wycofana z rynku.',
    nextState: {
      ...save,
      ownedCars: nextOwnedCars,
      p2pCarRental: {
        ...p2p,
        offers: nextOffers,
        inquiries: nextInquiries,
      },
    },
  };
}

/**
 * Accepts an incoming client rental proposal.
 * The car is rented out, advance payout is credited to player's bank account, and contract begins.
 */
export function acceptClientRentalOffer(
  save: SaveGame,
  inquiryId: string
): { ok: boolean; message: string; nextState: SaveGame } {
  const p2p = ensureP2PRentalState(save);
  const inquiry = p2p.inquiries.find((inq) => inq.id === inquiryId);
  if (!inquiry) {
    return { ok: false, message: 'Zapytanie nie istnieje lub wygasło.', nextState: save };
  }

  const car = (save.ownedCars || []).find((c) => c.id === inquiry.carId);
  if (!car) {
    return { ok: false, message: 'Samochód przypisany do tej oferty nie został odnaleziony.', nextState: save };
  }

  const alreadyRented = p2p.activeRentals.find(
    (r) => r.carId === inquiry.carId && r.status === 'active'
  );
  if (alreadyRented) {
    return {
      ok: false,
      message: `To auto jest już wynajmowane przez innego klienta (${alreadyRented.clientName}).`,
      nextState: save,
    };
  }

  const endDate = addDaysISO(save.currentDate, inquiry.durationDays);
  const upfrontPayoutPln = inquiry.totalPayoutPln; // Full earnings paid upfront into bank account
  const offer = p2p.offers[car.id];
  const kmLimitTotal = (offer?.kmLimitPerDay || 250) * inquiry.durationDays;

  const activeRental: ActiveCarRentalOut = {
    id: `rent_${car.id}_${Date.now()}`,
    carId: car.id,
    brand: car.config.brand,
    model: car.config.modelName,
    plateNumber: car.plateNumber,
    clientName: inquiry.clientName,
    clientAvatarEmoji: inquiry.clientAvatarEmoji,
    clientRating: inquiry.clientRating,
    rentalPurpose: inquiry.rentalPurpose,
    startDate: save.currentDate,
    endDate,
    durationDays: inquiry.durationDays,
    daysRemaining: inquiry.durationDays,
    dailyRatePln: inquiry.offeredDailyRatePln,
    totalExpectedEarningsPln: inquiry.totalPayoutPln,
    collectedEarningsPln: upfrontPayoutPln,
    depositBlockedPln: inquiry.depositPln,
    startMileageKm: car.mileageKm,
    startFuelPct: car.fuelPct ?? 100,
    startTechPct: car.techPct ?? 100,
    kmLimitTotal,
    drivenKmSoFar: 0,
    status: 'active',
  };

  // Remove accepted inquiry and other pending inquiries for this car
  const nextInquiries = p2p.inquiries.filter((inq) => inq.id !== inquiryId && inq.carId !== car.id);

  // Update car metadata
  const updatedCar: OwnedCar = {
    ...car,
    activeP2PRental: activeRental,
  };

  // If car is player's currently selected drive car, pick another available car
  let nextSelectedCarId = save.selectedCarId;
  if (nextSelectedCarId === car.id) {
    const fallback = (save.ownedCars || []).find((c) => c.id !== car.id && !c.activeP2PRental);
    nextSelectedCarId = fallback ? fallback.id : null;
  }

  const nextOwnedCars = (save.ownedCars || []).map((c) => (c.id === car.id ? updatedCar : c));

  // Credit payment to player's bank account
  const newBankBalance = Math.round((save.bankBalance + upfrontPayoutPln) * 100) / 100;
  const newBalance = Math.round((save.balance + upfrontPayoutPln) * 100) / 100;

  const nextTransactions = [
    {
      id: `tx_p2p_${Date.now()}`,
      date: save.currentDate,
      title: `Wynajem auta: ${car.config.brand} ${car.config.modelName} (${inquiry.durationDays} dni)`,
      counterparty: `Najemca: ${inquiry.clientName}`,
      category: 'car' as const,
      amount: upfrontPayoutPln,
      balanceAfter: newBankBalance,
    },
    ...save.transactions,
  ];

  const nextState: SaveGame = {
    ...save,
    bankBalance: newBankBalance,
    balance: newBalance,
    transactions: nextTransactions,
    selectedCarId: nextSelectedCarId,
    ownedCars: nextOwnedCars,
    p2pCarRental: {
      ...p2p,
      inquiries: nextInquiries,
      activeRentals: [...p2p.activeRentals, activeRental],
      totalEarningsAllTime: p2p.totalEarningsAllTime + upfrontPayoutPln,
    },
  };

  return {
    ok: true,
    message: `Umowa podpisana! Klient ${inquiry.clientName} odebrał kluczyki do ${car.config.brand} ${car.config.modelName}. Na Twoje konto wpłynęło +${formatPLN(upfrontPayoutPln)}.`,
    nextState,
  };
}

/**
 * Rejects a client rental proposal.
 */
export function rejectClientRentalOffer(
  save: SaveGame,
  inquiryId: string
): { ok: boolean; message: string; nextState: SaveGame } {
  const p2p = ensureP2PRentalState(save);
  const nextInquiries = p2p.inquiries.filter((inq) => inq.id !== inquiryId);

  return {
    ok: true,
    message: 'Oferta najmu została odrzucona.',
    nextState: {
      ...save,
      p2pCarRental: {
        ...p2p,
        inquiries: nextInquiries,
      },
    },
  };
}

/**
 * Early termination of an active rental by the player.
 */
export function terminateP2PRentalEarly(
  save: SaveGame,
  rentalId: string
): { ok: boolean; message: string; nextState: SaveGame } {
  const p2p = ensureP2PRentalState(save);
  const activeRental = p2p.activeRentals.find((r) => r.id === rentalId && r.status === 'active');
  if (!activeRental) {
    return { ok: false, message: 'Nie odnaleziono aktywnego wynajmu.', nextState: save };
  }

  const car = (save.ownedCars || []).find((c) => c.id === activeRental.carId);
  const drivenKm = activeRental.drivenKmSoFar || Math.round(activeRental.durationDays * 75);

  const completedRecord: CompletedRentalRecord = {
    id: `rec_${activeRental.id}`,
    carId: activeRental.carId,
    brand: activeRental.brand,
    model: activeRental.model,
    plateNumber: activeRental.plateNumber,
    clientName: activeRental.clientName,
    clientAvatarEmoji: activeRental.clientAvatarEmoji,
    rentalPurpose: activeRental.rentalPurpose,
    startDate: activeRental.startDate,
    endDate: save.currentDate,
    durationDays: Math.max(1, activeRental.durationDays - activeRental.daysRemaining),
    totalEarningsPln: activeRental.collectedEarningsPln,
    drivenKm,
    fuelDifferencePct: 0,
    fuelSettlementPln: 0,
    conditionFeedback: 'Wynajem zakończony przedwcześnie na życzenie właściciela pojazdu.',
    clientRating: activeRental.clientRating,
  };

  const nextActiveRentals = p2p.activeRentals.filter((r) => r.id !== rentalId);
  const nextCompleted = [completedRecord, ...p2p.completedHistory];

  const nextOwnedCars = (save.ownedCars || []).map((c) => {
    if (c.id === activeRental.carId) {
      return {
        ...c,
        activeP2PRental: undefined,
        mileageKm: (c.mileageKm || 0) + drivenKm,
      };
    }
    return c;
  });

  return {
    ok: true,
    message: `Wynajem został zakończony. Pojazd ${activeRental.brand} ${activeRental.model} powrócił do Twojego garażu (+${drivenKm} km).`,
    nextState: {
      ...save,
      ownedCars: nextOwnedCars,
      p2pCarRental: {
        ...p2p,
        activeRentals: nextActiveRentals,
        completedHistory: nextCompleted,
      },
    },
  };
}

/**
 * Daily simulation tick for P2P car rentals.
 * Accrues kilometers, checks for returns, finishes contracts, and replenishes inquiries.
 */
export function processP2PRentalsDayTick(
  save: SaveGame,
  nextDate: string
): { nextSave: SaveGame; highlights: string[] } {
  const p2p = ensureP2PRentalState(save);
  const highlights: string[] = [];

  let nextActiveRentals: ActiveCarRentalOut[] = [];
  let nextCompletedHistory = [...p2p.completedHistory];
  let carUpdates: Record<string, Partial<OwnedCar>> = {};

  // Process currently active rentals
  for (const rental of p2p.activeRentals) {
    const daysLeft = rental.daysRemaining - 1;
    const dailyKm = Math.round(50 + Math.random() * 110);
    const updatedDrivenKm = rental.drivenKmSoFar + dailyKm;

    if (daysLeft <= 0 || nextDate >= rental.endDate) {
      // Contract completed!
      const finalRecord: CompletedRentalRecord = {
        id: `rec_${rental.id}`,
        carId: rental.carId,
        brand: rental.brand,
        model: rental.model,
        plateNumber: rental.plateNumber,
        clientName: rental.clientName,
        clientAvatarEmoji: rental.clientAvatarEmoji,
        rentalPurpose: rental.rentalPurpose,
        startDate: rental.startDate,
        endDate: nextDate,
        durationDays: rental.durationDays,
        totalEarningsPln: rental.totalExpectedEarningsPln,
        drivenKm: updatedDrivenKm,
        fuelDifferencePct: 0,
        fuelSettlementPln: 0,
        conditionFeedback: 'Klient zwrócił samochód w nienagannym stanie, zatankowany i czysty.',
        clientRating: rental.clientRating,
      };

      nextCompletedHistory.unshift(finalRecord);
      carUpdates[rental.carId] = {
        activeP2PRental: undefined,
        mileageKm: (save.ownedCars.find((c) => c.id === rental.carId)?.mileageKm || 0) + updatedDrivenKm,
        fuelPct: 100, // Returned refueled
      };

      highlights.push(
        `🚗 Klient ${rental.clientName} zwrócił wynajęty samochód ${rental.brand} ${rental.model} (+${updatedDrivenKm} km). Wynajem w pełni rozliczony (zarobek: ${formatPLN(rental.totalExpectedEarningsPln)}).`
      );
    } else {
      nextActiveRentals.push({
        ...rental,
        daysRemaining: daysLeft,
        drivenKmSoFar: updatedDrivenKm,
      });
    }
  }

  // Replenish client inquiries for listed cars if inquiries count is low
  let nextInquiries = [...p2p.inquiries].filter((inq) => {
    // Keep inquiries that have not expired
    const exp = inq.expiresInDays - 1;
    return exp > 0;
  });

  const listedCars = (save.ownedCars || []).filter((c) => {
    const offer = p2p.offers[c.id];
    const isRented = nextActiveRentals.some((r) => r.carId === c.id);
    return offer && offer.isListed && !isRented && !c.confiscatedByPolice;
  });

  for (const car of listedCars) {
    const carInquiries = nextInquiries.filter((inq) => inq.carId === car.id);
    if (carInquiries.length < 2) {
      const offer = p2p.offers[car.id];
      const fresh = generateClientRentalInquiriesForCar(save, car, offer, 1);
      nextInquiries = [...nextInquiries, ...fresh];
      if (Math.random() < 0.4) {
        highlights.push(`Otrzymałeś nowe zapytanie o wynajem ${car.config.brand} ${car.config.modelName} od klienta ${fresh[0].clientName}.`);
      }
    }
  }

  const nextOwnedCars = (save.ownedCars || []).map((c) => {
    const patch = carUpdates[c.id];
    if (patch) {
      return { ...c, ...patch };
    }
    return c;
  });

  const nextSave: SaveGame = {
    ...save,
    ownedCars: nextOwnedCars,
    p2pCarRental: {
      ...p2p,
      activeRentals: nextActiveRentals,
      completedHistory: nextCompletedHistory,
      inquiries: nextInquiries,
    },
  };

  return {
    nextSave,
    highlights,
  };
}

/**
 * Generates fresh client rental inquiries on demand for listed vehicles.
 */
export function refreshP2PRentalInquiries(
  save: SaveGame
): { ok: boolean; message: string; nextState: SaveGame } {
  const p2p = ensureP2PRentalState(save);
  const listedCars = (save.ownedCars || []).filter((c) => {
    const offer = p2p.offers[c.id];
    const isRented = p2p.activeRentals.some((r) => r.carId === c.id && r.status === 'active');
    return offer && offer.isListed && !isRented && !c.confiscatedByPolice;
  });

  if (listedCars.length === 0) {
    return {
      ok: false,
      message: 'Najpierw wystaw co najmniej jeden samochód na wynajem w zakładce „Składaj oferty (Moje auta)”.',
      nextState: save,
    };
  }

  let newInquiries = [...p2p.inquiries];
  let addedCount = 0;

  for (const car of listedCars) {
    const offer = p2p.offers[car.id];
    const existingForCar = newInquiries.filter((inq) => inq.carId === car.id);
    if (existingForCar.length < 4) {
      const fresh = generateClientRentalInquiriesForCar(save, car, offer, 2);
      newInquiries = [...fresh, ...newInquiries];
      addedCount += fresh.length;
    }
  }

  if (addedCount === 0) {
    return {
      ok: false,
      message: 'Masz już komplet oczekujących zapytań dla wszystkich wystawionych aut.',
      nextState: save,
    };
  }

  return {
    ok: true,
    message: `Otrzymano ${addedCount} nowych propozycji wynajmu od zweryfikowanych klientów!`,
    nextState: {
      ...save,
      p2pCarRental: {
        ...p2p,
        inquiries: newInquiries,
      },
    },
  };
}

