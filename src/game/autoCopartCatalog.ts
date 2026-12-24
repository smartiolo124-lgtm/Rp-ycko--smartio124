import type { CarBodyType } from './cars';
import type { FuelType } from './usedCars';

export type CopartBrandCategory =
  | 'Audi'
  | 'BMW'
  | 'Mercedes-Benz'
  | 'Volkswagen'
  | 'Toyota'
  | 'Porsche'
  | 'Ford'
  | 'Pozostałe';

export const COPART_CATEGORIES: CopartBrandCategory[] = [
  'Audi',
  'BMW',
  'Mercedes-Benz',
  'Volkswagen',
  'Toyota',
  'Porsche',
  'Ford',
  'Pozostałe',
];

export interface CopartCatalogVehicleDef {
  id: string;
  num: number;
  category: CopartBrandCategory;
  brand: string;
  model: string;
  version: string;
  year: number;
  startingBidUsd: number;
  startingBidPln: number;
  mileageKm: number;
  engineLabel: string;
  displacementCc: number;
  hp: number;
  fuel: FuelType;
  gearbox: string;
  drive: 'FWD' | 'RWD' | 'AWD';
  bodyType: CarBodyType;
  wmi: string;
  photoUrl: string;
  galleryPhotos: {
    front: string;
    rear: string;
    left: string;
    right: string;
    interior: string;
    damage: string;
  };
}

export const COPART_USD_TO_PLN = 4.0;

type CompactCopartRow = [
  num: number,
  category: CopartBrandCategory,
  brand: string,
  model: string,
  version: string,
  year: number,
  startingBidUsd: number,
  mileageKm: number,
  engineLabel: string,
  displacementCc: number,
  hp: number,
  fuel: FuelType,
  gearbox: string,
  drive: 'FWD' | 'RWD' | 'AWD',
  bodyType: CarBodyType,
  wmi: string,
  photoUrl: string,
  rearPhoto?: string,
  interiorPhoto?: string,
];

const DEFAULT_INTERIOR_PHOTO = '/assets/aistudio/1796586744202_720b601b.jpg';
const DEFAULT_DAMAGE_PHOTO = '/assets/aistudio/1796586754069_a54511a1.jpg';
const ALT_SIDE_PHOTO = '/assets/aistudio/1796586758175_e382b0be.jpg';

const RAW_COPART_50: CompactCopartRow[] = [
  // ================= AUDI (7) =================
  [1, 'Audi', 'Audi', 'A4 B5', '1.8T Quattro', 1998, 1250, 224000, '1.8T R4', 1781, 150, 'Benzyna', 'Manualna 5-biegowa', 'AWD', 'sedan', 'WAU', '/assets/aistudio/1796409273428_cd448089.jpg'],
  [2, 'Audi', 'Audi', 'A6 C6', '3.0 TFSI Quattro', 2010, 3900, 168000, '3.0 V6 Supercharged', 2995, 300, 'Benzyna', 'Automatyczna Tiptronic 6', 'AWD', 'sedan', 'WAU', '/assets/aistudio/1796409287717_bb2f802e.jpg'],
  [3, 'Audi', 'Audi', 'S4 B8.5', '3.0T Quattro Premium Plus', 2014, 7200, 134000, '3.0 V6 TFSI', 2995, 333, 'Benzyna', 'Automatyczna S tronic 7', 'AWD', 'sedan', 'WAU', '/assets/cars/rental_audi_rs3.jpg'],
  [4, 'Audi', 'Audi', 'Q5', '2.0 TFSI Premium', 2018, 8600, 96000, '2.0 R4 Turbo', 1984, 252, 'Benzyna', 'Automatyczna S tronic 7', 'AWD', 'suv', 'WA1', '/assets/aistudio/1796409301450_ff450939.jpg'],
  [5, 'Audi', 'Audi', 'RS3 8V', '2.5 TFSI Quattro', 2019, 19800, 62000, '2.5 R5 Turbo', 2480, 400, 'Benzyna', 'Automatyczna S tronic 7', 'AWD', 'sedan', 'WAU', '/assets/cars/rental_audi_rs3.jpg'],
  [6, 'Audi', 'Audi', 'RS6 Avant C8', '4.0 TFSI Quattro', 2022, 46500, 34000, '4.0 V8 Biturbo MHEV', 3996, 600, 'Hybryda', 'Automatyczna Tiptronic 8', 'AWD', 'sedan', 'WAU', '/assets/cars/rental_audi_rs6.jpg'],
  [7, 'Audi', 'Audi', 'A5 Sportback', '45 TFSI S line', 2024, 21900, 14500, '2.0 R4 Turbo', 1984, 261, 'Benzyna', 'Automatyczna S tronic 7', 'AWD', 'coupe', 'WAU', '/assets/cars/rental_audi_rs6.jpg'],

  // ================= BMW (7) =================
  [8, 'BMW', 'BMW', 'E36 M3', '3.2 Coupe US-Spec', 1997, 8900, 189000, '3.2 R6 S52', 3152, 240, 'Benzyna', 'Manualna 5-biegowa', 'RWD', 'coupe', 'WBS', '/assets/cars/bmw_sheet_1.jpg'],
  [9, 'BMW', 'BMW', 'E46 330Ci', 'ZHP Performance Package', 2004, 4100, 174000, '3.0 R6 M54', 2979, 235, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'WBA', '/assets/cars/bmw_sheet_2.jpg'],
  [10, 'BMW', 'BMW', 'E92 M3', '4.0 V8 Coupe', 2011, 14200, 118000, '4.0 V8 S65', 3999, 414, 'Benzyna', 'Automatyczna M-DCT 7', 'RWD', 'coupe', 'WBS', '/assets/cars/bmw_sheet_3.jpg'],
  [11, 'BMW', 'BMW', 'F30 340i', 'M Sport xDrive', 2017, 9800, 102000, '3.0 R6 B58 Turbo', 2998, 326, 'Benzyna', 'Automatyczna ZF 8HP', 'AWD', 'sedan', 'WBA', '/assets/cars/bmw_sheet_4.jpg'],
  [12, 'BMW', 'BMW', 'M2 Competition F87', '3.0 TwinTurbo', 2020, 26400, 48000, '3.0 R6 S55', 2979, 410, 'Benzyna', 'Automatyczna M-DCT 7', 'RWD', 'coupe', 'WBS', '/assets/cars/rental_bmw_m2.jpg'],
  [13, 'BMW', 'BMW', 'X5 G05', 'xDrive40i M Sport', 2021, 22900, 61000, '3.0 R6 B58', 2998, 335, 'Benzyna', 'Automatyczna ZF 8HP', 'AWD', 'suv', '5UX', '/assets/cars/bmw_sheet_5.jpg'],
  [14, 'BMW', 'BMW', 'M3 Competition G80', 'xDrive Carbon Pack', 2024, 41200, 11200, '3.0 R6 S58', 2993, 510, 'Benzyna', 'Automatyczna M Steptronic 8', 'AWD', 'sedan', 'WBS', '/assets/cars/rental_bmw_m3_touring.jpg'],

  // ================= MERCEDES-BENZ (7) =================
  [15, 'Mercedes-Benz', 'Mercedes-Benz', 'S500 W140', '5.0 V8 Long', 1995, 3400, 212000, '5.0 V8 M119', 4973, 320, 'Benzyna', 'Automatyczna 4-biegowa', 'RWD', 'sedan', 'WDB', '/assets/aistudio/1796409298335_43184e75.jpg'],
  [16, 'Mercedes-Benz', 'Mercedes-Benz', 'E55 AMG W211', '5.4 V8 Kompressor', 2005, 8400, 156000, '5.4 V8 Kompressor', 5439, 469, 'Benzyna', 'Automatyczna 5G-Tronic', 'RWD', 'sedan', 'WDB', '/assets/aistudio/1796409298335_43184e75.jpg'],
  [17, 'Mercedes-Benz', 'Mercedes-Benz', 'C63 AMG W204', '6.2 V8 P31', 2012, 16500, 114000, '6.2 V8 M156', 6208, 487, 'Benzyna', 'Automatyczna Speedshift MCT 7', 'RWD', 'sedan', 'WDD', '/assets/cars/rental_amg_c63.jpg'],
  [18, 'Mercedes-Benz', 'Mercedes-Benz', 'CLA 45 AMG', '2.0 Turbo 4MATIC', 2016, 10200, 99000, '2.0 R4 M133', 1991, 381, 'Benzyna', 'Automatyczna DCT 7', 'AWD', 'coupe', 'WDD', '/assets/cars/rental_amg_a35.jpg'],
  [19, 'Mercedes-Benz', 'Mercedes-Benz', 'E63 S AMG W213', '4.0 V8 Biturbo 4MATIC+', 2019, 29800, 67000, '4.0 V8 M177', 3982, 612, 'Benzyna', 'Automatyczna MCT 9', 'AWD', 'sedan', 'WDD', '/assets/cars/rental_amg_c63.jpg'],
  [20, 'Mercedes-Benz', 'Mercedes-Benz', 'A45 S AMG', '2.0 Turbo 4MATIC+', 2022, 24900, 29000, '2.0 R4 M139', 1991, 421, 'Benzyna', 'Automatyczna DCT 8', 'AWD', 'hatchback', 'W1K', '/assets/cars/rental_amg_a45s.jpg'],
  [21, 'Mercedes-Benz', 'Mercedes-Benz', 'CLE 53 AMG', '3.0 Turbo 4MATIC+', 2025, 38900, 6400, '3.0 R6 MHEV', 2999, 449, 'Hybryda', 'Automatyczna TCT 9', 'AWD', 'coupe', 'W1K', '/assets/cars/rental_amg_c63.jpg'],

  // ================= VOLKSWAGEN (6) =================
  [22, 'Volkswagen', 'Volkswagen', 'Jetta GLX VR6', '2.8 V6', 1999, 1400, 238000, '2.8 VR6', 2792, 174, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', '3VW', '/assets/cars/vw_sheet_1.jpg'],
  [23, 'Volkswagen', 'Volkswagen', 'Golf R32 Mk4', '3.2 VR6 4Motion', 2004, 11800, 146000, '3.2 VR6', 3189, 240, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'hatchback', 'WVW', '/assets/cars/vw_sheet_2.jpg'],
  [24, 'Volkswagen', 'Volkswagen', 'Golf GTI Mk6', '2.0 TSI Autobahn', 2012, 4600, 142000, '2.0 R4 TSI', 1984, 200, 'Benzyna', 'Automatyczna DSG 6', 'FWD', 'hatchback', 'WVW', '/assets/cars/vw_sheet_3.jpg'],
  [25, 'Volkswagen', 'Volkswagen', 'Golf R Mk7.5', '2.0 TSI 4Motion', 2018, 12900, 88000, '2.0 R4 TSI', 1984, 292, 'Benzyna', 'Automatyczna DSG 7', 'AWD', 'hatchback', 'WVW', '/assets/cars/rental_golf_8r.jpg'],
  [26, 'Volkswagen', 'Volkswagen', 'Tiguan SEL R-Line', '2.0 TSI 4Motion', 2021, 9700, 71000, '2.0 R4 TSI', 1984, 184, 'Benzyna', 'Automatyczna 8-biegowa', 'AWD', 'suv', '3VV', '/assets/cars/vw_sheet_4.jpg'],
  [27, 'Volkswagen', 'Volkswagen', 'Golf R Mk8', '2.0 TSI 20th Anniversary', 2023, 21500, 27000, '2.0 R4 TSI', 1984, 315, 'Benzyna', 'Automatyczna DSG 7', 'AWD', 'hatchback', 'WVW', '/assets/cars/rental_golf_8r.jpg'],

  // ================= TOYOTA (6) =================
  [28, 'Toyota', 'Toyota', 'Supra MK4', '3.0 TwinTurbo Targa', 1996, 28500, 132000, '3.0 R6 2JZ-GTE', 2997, 320, 'Benzyna', 'Manualna 6-biegowa Getrag', 'RWD', 'coupe', 'JT2', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [29, 'Toyota', 'Toyota', 'Land Cruiser 100', '4.7 V8 AWD', 2003, 7600, 241000, '4.7 V8 2UZ-FE', 4664, 235, 'Benzyna', 'Automatyczna 5-biegowa', 'AWD', 'suv', 'JTE', '/assets/aistudio/1796409301450_ff450939.jpg'],
  [30, 'Toyota', 'Toyota', 'Camry XSE', '3.5 V6', 2018, 8400, 89000, '3.5 V6 2GR-FKS', 3456, 301, 'Benzyna', 'Automatyczna 8-biegowa', 'FWD', 'sedan', '4T1', '/assets/aistudio/1796409287717_bb2f802e.jpg'],
  [31, 'Toyota', 'Toyota', 'RAV4 Hybrid Limited', '2.5 e-AWD', 2020, 11900, 66000, '2.5 R4 Hybrid', 2487, 219, 'Hybryda', 'Automatyczna e-CVT', 'AWD', 'suv', '2T3', '/assets/aistudio/1796409301450_ff450939.jpg'],
  [32, 'Toyota', 'Toyota', 'GR Supra', '3.0 Premium A91', 2021, 22400, 39000, '3.0 R6 B58', 2998, 382, 'Benzyna', 'Automatyczna ZF 8HP', 'RWD', 'coupe', 'WZ1', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [33, 'Toyota', 'Toyota', 'GR Corolla', 'Circuit Edition 1.6T', 2024, 21800, 12500, '1.6 R3 Turbo G16E-GTS', 1618, 300, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'hatchback', 'JTN', '/assets/cars/rental_golf_8r.jpg'],

  // ================= PORSCHE (6) =================
  [34, 'Porsche', 'Porsche', '911 Carrera 996', '3.4 Coupe', 2001, 12900, 148000, '3.4 Boxer 6', 3387, 300, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'WP0', '/assets/cars/porsche_sheet_1.jpg'],
  [35, 'Porsche', 'Porsche', 'Cayman S 987.2', '3.4 PDK', 2010, 16200, 98000, '3.4 Boxer 6', 3436, 320, 'Benzyna', 'Automatyczna PDK 7', 'RWD', 'coupe', 'WP0', '/assets/cars/porsche_sheet_2.jpg'],
  [36, 'Porsche', 'Porsche', 'Cayenne Turbo 958', '4.8 V8 TwinTurbo', 2014, 13400, 126000, '4.8 V8 Biturbo', 4806, 500, 'Benzyna', 'Automatyczna Tiptronic S 8', 'AWD', 'suv', 'WP1', '/assets/cars/porsche_sheet_3.jpg'],
  [37, 'Porsche', 'Porsche', 'Macan GTS', '3.0 V6 Biturbo', 2018, 19800, 74000, '3.0 V6 Biturbo', 2997, 360, 'Benzyna', 'Automatyczna PDK 7', 'AWD', 'suv', 'WP1', '/assets/cars/rental_porsche_macan_gts.jpg'],
  [38, 'Porsche', 'Porsche', '911 Carrera S 992', '3.0 TwinTurbo PDK', 2021, 52400, 29000, '3.0 Boxer 6 Biturbo', 2981, 450, 'Benzyna', 'Automatyczna PDK 8', 'RWD', 'coupe', 'WP0', '/assets/cars/porsche_sheet_4.jpg'],
  [39, 'Porsche', 'Porsche', 'Taycan 4S', 'Performance Battery Plus', 2023, 34800, 22000, 'Dual Motor EV', 0, 571, 'Elektryczny', 'Automatyczna 2-biegowa EV', 'AWD', 'sedan', 'WP0', '/assets/cars/porsche_sheet_4.jpg'],

  // ================= FORD (5) =================
  [40, 'Ford', 'Ford', 'Mustang SVT Cobra', '4.6 V8 Coupe', 2003, 13200, 129000, '4.6 V8 Supercharged', 4601, 390, 'Benzyna', 'Manualna 6-biegowa T-56', 'RWD', 'coupe', '1FA', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [41, 'Ford', 'Ford', 'F-150 XLT', '3.5 EcoBoost 4x4 SuperCrew', 2016, 11400, 148000, '3.5 V6 EcoBoost', 3496, 365, 'Benzyna', 'Automatyczna 6-biegowa', 'AWD', 'suv', '1FT', '/assets/aistudio/1796409301450_ff450939.jpg'],
  [42, 'Ford', 'Ford', 'Focus RS Mk3', '2.3 EcoBoost AWD', 2017, 13800, 84000, '2.3 R4 EcoBoost', 2261, 350, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'hatchback', 'WF0', '/assets/cars/rental_golf_8r.jpg'],
  [43, 'Ford', 'Ford', 'Mustang GT', '5.0 V8 Performance Pack', 2021, 16900, 49000, '5.0 V8 Coyote', 5038, 460, 'Benzyna', 'Automatyczna 10R80', 'RWD', 'coupe', '1FA', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [44, 'Ford', 'Ford', 'Bronco Wildtrak', '2.7 EcoBoost Sasquatch', 2024, 24900, 16000, '2.7 V6 EcoBoost', 2694, 330, 'Benzyna', 'Automatyczna 10-biegowa', 'AWD', 'suv', '1FM', '/assets/aistudio/1796409301450_ff450939.jpg'],

  // ================= POZOSTAŁE (6) =================
  [45, 'Pozostałe', 'Honda', 'S2000 AP1', '2.0 VTEC Roadster', 2001, 11900, 142000, '2.0 R4 F20C', 1997, 240, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'JHM', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [46, 'Pozostałe', 'Subaru', 'Impreza WRX STI', '2.5 Turbo AWD', 2007, 10800, 138000, '2.5 Boxer 4 EJ257', 2457, 293, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'JF1', '/assets/aistudio/1796409287717_bb2f802e.jpg'],
  [47, 'Pozostałe', 'Dodge', 'Challenger R/T Scat Pack', '6.4 HEMI V8', 2019, 17900, 62000, '6.4 V8 HEMI', 6417, 485, 'Benzyna', 'Automatyczna TorqueFlite 8', 'RWD', 'coupe', '2C3', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [48, 'Pozostałe', 'Chevrolet', 'Camaro SS 1LE', '6.2 V8 Track Pack', 2020, 19400, 44000, '6.2 V8 LT1', 6162, 455, 'Benzyna', 'Manualna 6-biegowa TR-6060', 'RWD', 'coupe', '1G1', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [49, 'Pozostałe', 'Tesla', 'Model 3 Performance', 'Dual Motor AWD', 2022, 16800, 41000, 'Dual Motor EV', 0, 510, 'Elektryczny', 'Automatyczna 1-biegowa EV', 'AWD', 'sedan', '5YJ', '/assets/aistudio/1796409287717_bb2f802e.jpg'],
  [50, 'Pozostałe', 'Lamborghini', 'Huracan EVO', '5.2 V10 AWD Spyder', 2025, 118000, 4900, '5.2 V10 NA', 5204, 640, 'Benzyna', 'Automatyczna LDF 7', 'AWD', 'coupe', 'ZHW', '/assets/cars/lamborghini_sheet_1.jpg'],
];

export const AUTO_COPART_CATALOG: CopartCatalogVehicleDef[] = RAW_COPART_50.map(
  ([
    num,
    category,
    brand,
    model,
    version,
    year,
    startingBidUsd,
    mileageKm,
    engineLabel,
    displacementCc,
    hp,
    fuel,
    gearbox,
    drive,
    bodyType,
    wmi,
    photoUrl,
    rearPhoto,
    interiorPhoto,
  ]) => ({
    id: `copart_cat_${String(num).padStart(2, '0')}`,
    num,
    category,
    brand,
    model,
    version,
    year,
    startingBidUsd,
    startingBidPln: Math.round((startingBidUsd * COPART_USD_TO_PLN) / 100) * 100,
    mileageKm,
    engineLabel,
    displacementCc,
    hp,
    fuel,
    gearbox,
    drive,
    bodyType,
    wmi,
    photoUrl,
    galleryPhotos: {
      front: photoUrl,
      rear: rearPhoto || photoUrl,
      left: ALT_SIDE_PHOTO,
      right: photoUrl,
      interior: interiorPhoto || DEFAULT_INTERIOR_PHOTO,
      damage: DEFAULT_DAMAGE_PHOTO,
    },
  })
);
