// P2P Car Rental Host Types (Wynajem posiadanych aut innym kierowcom)

export type ClientDrivingStyle = 'Wzorowy' | 'Spokojny' | 'Dynamiczny' | 'Młody kierowca';

export type RentalPurpose =
  | 'Wyjazd weekendowy w góry'
  | 'Delegacja biznesowa'
  | 'Praca na Uber / Bolt'
  | 'Auto zastępcze po stłuczce'
  | 'Ślub i sesja zdjęciowa'
  | 'Wyjazd wakacyjny nad morze'
  | 'Dojazdy do pracy'
  | 'Transport paczek i kurier'
  | 'Spotkania z klientami VIP';

export interface PlayerCarRentalOfferConfig {
  carId: string;
  isListed: boolean;
  dailyRatePln: number;
  depositPln: number;
  kmLimitPerDay: number; // 0 = bez limitu
  minDriverAge: number; // np. 18, 21, 25
  minLicenseYears: number; // np. 1, 2, 3
  allowUberDelivery: boolean;
  listedDate: string;
  autoAcceptVerifiedClients?: boolean;
}

export interface ClientRentalInquiry {
  id: string;
  carId: string;
  clientName: string;
  clientAvatarEmoji: string;
  clientRating: number; // 1.0 - 5.0
  clientTripsCount: number;
  clientAge: number;
  clientDrivingStyle: ClientDrivingStyle;
  rentalPurpose: RentalPurpose;
  durationDays: number;
  offeredDailyRatePln: number;
  totalPayoutPln: number;
  depositPln: number;
  dateCreated: string;
  expiresInDays: number;
  notes: string;
}

export interface ActiveCarRentalOut {
  id: string;
  carId: string;
  brand: string;
  model: string;
  plateNumber: string;
  clientName: string;
  clientAvatarEmoji: string;
  clientRating: number;
  rentalPurpose: RentalPurpose;
  startDate: string;
  endDate: string;
  durationDays: number;
  daysRemaining: number;
  dailyRatePln: number;
  totalExpectedEarningsPln: number;
  collectedEarningsPln: number;
  depositBlockedPln: number;
  startMileageKm: number;
  startFuelPct: number;
  startTechPct: number;
  kmLimitTotal: number;
  drivenKmSoFar: number;
  status: 'active' | 'completed' | 'terminated_early';
}

export interface CompletedRentalRecord {
  id: string;
  carId: string;
  brand: string;
  model: string;
  plateNumber: string;
  clientName: string;
  clientAvatarEmoji: string;
  rentalPurpose: RentalPurpose;
  startDate: string;
  endDate: string;
  durationDays: number;
  totalEarningsPln: number;
  drivenKm: number;
  fuelDifferencePct: number;
  fuelSettlementPln: number;
  conditionFeedback: string;
  clientRating: number;
}

export interface P2PCarRentalState {
  offers: Record<string, PlayerCarRentalOfferConfig>;
  inquiries: ClientRentalInquiry[];
  activeRentals: ActiveCarRentalOut[];
  completedHistory: CompletedRentalRecord[];
  totalEarningsAllTime: number;
}
