import type { CarBodyType } from './cars';
import type { FuelType } from './usedCars';

export type AuctionCategoryId =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10;

export interface AuctionCategoryDef {
  id: AuctionCategoryId;
  label: string;
  shortLabel: string;
  rangeLabel: string;
}

export const AUCTION_CATEGORIES: AuctionCategoryDef[] = [
  { id: 1, label: '1. Volkswagen', shortLabel: 'VW', rangeLabel: '1–15' },
  { id: 2, label: '2. BMW', shortLabel: 'BMW', rangeLabel: '16–30' },
  { id: 3, label: '3. Mercedes-Benz', shortLabel: 'Mercedes', rangeLabel: '31–45' },
  { id: 4, label: '4. Audi', shortLabel: 'Audi', rangeLabel: '46–60' },
  { id: 5, label: '5. Renault, Peugeot i Citroën', shortLabel: 'Francuskie', rangeLabel: '61–75' },
  { id: 6, label: '6. Ford, Opel i SEAT', shortLabel: 'Ford/Opel/SEAT', rangeLabel: '76–90' },
  { id: 7, label: '7. Toyota, Honda, Mazda, Nissan i Mitsubishi', shortLabel: 'Japońskie', rangeLabel: '91–110' },
  { id: 8, label: '8. Fiat, Alfa Romeo, Volvo, Saab i MINI', shortLabel: 'Włoskie/Skand./MINI', rangeLabel: '111–130' },
  { id: 9, label: '9. Porsche, Chevrolet, Dodge, Subaru i inne sportowe', shortLabel: 'Sportowe', rangeLabel: '131–150' },
  { id: 10, label: '10. Klasyki i zwykłe samochody używane', shortLabel: 'Klasyki i używane', rangeLabel: '151–200' },
];

export interface AuctionVehicleVariantSpec {
  name: string;
  displacementCc: number;
  hp: number;
  fuel: FuelType;
  gearbox: string;
  drive: 'FWD' | 'RWD' | 'AWD';
}

export interface AuctionCatalogVehicleDef {
  num: number;
  id: string;
  category: AuctionCategoryId;
  brand: string;
  model: string;
  variantsLabel: string;
  productionDate: string; // MM/YYYY
  productionMonth: number;
  productionYear: number;
  pricePln: number;
  mileageKm: number;
  bodyType: CarBodyType;
  wmi: string;
  photoUrl?: string;
  defaultDisplacementCc: number;
  defaultHp: number;
  defaultFuel: FuelType;
  defaultGearbox: string;
  defaultDrive: 'FWD' | 'RWD' | 'AWD';
  variants: string[];
  altFuels?: FuelType[];
  altGearboxes?: string[];
  altDrives?: Array<'FWD' | 'RWD' | 'AWD'>;
}

type CompactEntry = [
  num: number,
  category: AuctionCategoryId,
  brand: string,
  model: string,
  variantsLabel: string,
  productionDate: string,
  pricePln: number,
  mileageKm: number,
  displacementCc: number,
  hp: number,
  fuel: FuelType,
  gearbox: string,
  drive: 'FWD' | 'RWD' | 'AWD',
  bodyType: CarBodyType,
  wmi: string,
  photoUrl?: string,
];

const RAW_200_ENTRIES: CompactEntry[] = [
  // =========================================================================
  // 1. VOLKSWAGEN (1–15)
  // =========================================================================
  [1, 1, 'Volkswagen', 'Golf II', 'GTI, G60, Rallye', '06/1990', 18500, 245000, 1781, 160, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'WVW', '/assets/aistudio/1796409273428_cd448089.jpg'],
  [2, 1, 'Volkswagen', 'Golf III', 'GTI, VR6, 16V', '09/1996', 14900, 268000, 2792, 174, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'WVW', '/assets/aistudio/1796409273428_cd448089.jpg'],
  [3, 1, 'Volkswagen', 'Golf IV', 'GTI, V5, R32', '04/2003', 22900, 231000, 3189, 241, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'hatchback', 'WVW', '/assets/aistudio/1796409273428_cd448089.jpg'],
  [4, 1, 'Volkswagen', 'Golf V', 'GTI, Edition 30, R32', '08/2008', 29900, 198000, 1984, 230, 'Benzyna', 'Automatyczna DSG 6-biegowa', 'FWD', 'hatchback', 'WVW', '/assets/aistudio/1796409287717_bb2f802e.jpg'],
  [5, 1, 'Volkswagen', 'Golf VI', 'GTI, GTD, R, Edition 35', '03/2012', 39900, 176000, 1984, 235, 'Benzyna', 'Automatyczna DSG 6-biegowa', 'AWD', 'hatchback', 'WVW', '/assets/aistudio/1796409287717_bb2f802e.jpg'],
  [6, 1, 'Volkswagen', 'Golf VII', 'GTI, Performance, Clubsport, R, GTD', '05/2017', 69900, 142000, 1984, 300, 'Benzyna', 'Automatyczna DSG 7-biegowa', 'AWD', 'hatchback', 'WVW', '/assets/cars/rental_golf_8r.jpg'],
  [7, 1, 'Volkswagen', 'Golf VIII', 'GTI, Clubsport, R, GTD', '02/2022', 119900, 78000, 1984, 320, 'Benzyna', 'Automatyczna DSG 7-biegowa', 'AWD', 'hatchback', 'WVW', '/assets/cars/rental_golf_8r.jpg'],
  [8, 1, 'Volkswagen', 'Polo', 'GTI, G40, BlueGT, R WRC', '07/2015', 39900, 145000, 1798, 192, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'WVW', '/assets/aistudio/1796409269592_d9dd5b0b.jpg'],
  [9, 1, 'Volkswagen', 'Passat B5', '1.8T, W8', '11/2003', 17900, 289000, 1781, 150, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', 'WVW', '/assets/aistudio/1796409289893_f3bd0973.jpg'],
  [10, 1, 'Volkswagen', 'Passat B6', 'R36, 3.2 V6', '04/2009', 31900, 220000, 3597, 300, 'Benzyna', 'Automatyczna DSG 6-biegowa', 'AWD', 'sedan', 'WVW', '/assets/aistudio/1796409289893_f3bd0973.jpg'],
  [11, 1, 'Volkswagen', 'Passat B7', '2.0 TSI, 3.6 V6', '08/2013', 42900, 183000, 1984, 211, 'Benzyna', 'Automatyczna DSG 6-biegowa', 'FWD', 'sedan', 'WVW', '/assets/aistudio/1796409289893_f3bd0973.jpg'],
  [12, 1, 'Volkswagen', 'Scirocco', '2.0 TSI, R', '06/2011', 39900, 169000, 1984, 265, 'Benzyna', 'Automatyczna DSG 6-biegowa', 'FWD', 'coupe', 'WVW'],
  [13, 1, 'Volkswagen', 'Corrado', 'G60, VR6', '05/1993', 29900, 214000, 2861, 190, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'coupe', 'WVW'],
  [14, 1, 'Volkswagen', 'Touareg', 'R50, V10 TDI', '03/2008', 39900, 245000, 4921, 350, 'Diesel', 'Automatyczna Tiptronic 6-biegowa', 'AWD', 'suv', 'WVG'],
  [15, 1, 'Volkswagen', 'Arteon', 'R, 2.0 TSI', '09/2021', 139900, 91000, 1984, 320, 'Benzyna', 'Automatyczna DSG 7-biegowa', 'AWD', 'sedan', 'WVW'],

  // =========================================================================
  // 2. BMW (16–30)
  // =========================================================================
  [16, 2, 'BMW', 'E30', '325i, 325is, M3', '04/1990', 69900, 220000, 2494, 170, 'Benzyna', 'Manualna 5-biegowa', 'RWD', 'coupe', 'WBA', '/assets/aistudio/1796409308533_f3b8f3ac.jpg'],
  [17, 2, 'BMW', 'E36', '328i, M3, M3 GT', '06/1998', 39900, 245000, 3201, 321, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'WBS', '/assets/aistudio/1796409308533_f3b8f3ac.jpg'],
  [18, 2, 'BMW', 'E46', '330i, 330Ci, M3, M3 CSL', '08/2004', 49900, 219000, 2979, 231, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'WBA', '/assets/aistudio/1796409308533_f3b8f3ac.jpg'],
  [19, 2, 'BMW', 'E90', '335i, 335d, M3', '05/2009', 44900, 225000, 2979, 306, 'Benzyna', 'Automatyczna Steptronic 6-biegowa', 'RWD', 'sedan', 'WBA', '/assets/aistudio/1796409308533_f3b8f3ac.jpg'],
  [20, 2, 'BMW', 'F30', '335i, 340i, M3', '07/2016', 89900, 154000, 2998, 326, 'Benzyna', 'Automatyczna ZF 8-biegowa', 'RWD', 'sedan', 'WBA', '/assets/cars/rental_bmw_m3_touring.jpg'],
  [21, 2, 'BMW', 'G20', 'M340i, M3, M3 Competition', '10/2021', 189900, 82000, 2998, 374, 'Benzyna', 'Automatyczna ZF 8-biegowa', 'AWD', 'sedan', 'WBA', '/assets/cars/rental_bmw_m3_touring.jpg'],
  [22, 2, 'BMW', 'E39', '540i, M5', '03/2002', 49900, 268000, 4398, 286, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'sedan', 'WBA', '/assets/aistudio/1796409309865_9ccdfe7d.jpg'],
  [23, 2, 'BMW', 'E60', '545i, 550i, M5', '05/2007', 45900, 230000, 4799, 367, 'Benzyna', 'Automatyczna SMG / 6-biegowa', 'RWD', 'sedan', 'WBA', '/assets/aistudio/1796409309865_9ccdfe7d.jpg'],
  [24, 2, 'BMW', 'F10', '550i, M5, M5 Competition', '09/2015', 99900, 167000, 4395, 560, 'Benzyna', 'Automatyczna M-DCT 7-biegowa', 'RWD', 'sedan', 'WBS', '/assets/aistudio/1796409309865_9ccdfe7d.jpg'],
  [25, 2, 'BMW', 'G30', 'M550i, M5, M5 Competition', '06/2020', 219900, 105000, 4395, 625, 'Benzyna', 'Automatyczna M Steptronic 8-biegowa', 'AWD', 'sedan', 'WBS', '/assets/aistudio/1796409309865_9ccdfe7d.jpg'],
  [26, 2, 'BMW', 'E87', '130i, 135i', '02/2009', 34900, 192000, 2996, 265, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'hatchback', 'WBA', '/assets/aistudio/1796409307205_9b37999b.jpg'],
  [27, 2, 'BMW', 'F20', 'M135i, M140i', '04/2017', 84900, 131000, 2998, 340, 'Benzyna', 'Automatyczna ZF 8-biegowa', 'RWD', 'hatchback', 'WBA', '/assets/aistudio/1796409307205_9b37999b.jpg'],
  [28, 2, 'BMW', 'E82', '135i, 1M Coupe', '08/2011', 79900, 165000, 2979, 306, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'WBA', '/assets/cars/rental_bmw_m2.jpg'],
  [29, 2, 'BMW', 'E92', '335i, M3, M3 GTS', '03/2012', 89900, 172000, 3999, 420, 'Benzyna', 'Automatyczna M-DCT 7-biegowa', 'RWD', 'coupe', 'WBS', '/assets/cars/rental_bmw_m2.jpg'],
  [30, 2, 'BMW', 'X5 E70', '4.8i, X5 M', '11/2010', 54900, 218000, 4799, 355, 'Benzyna', 'Automatyczna 6-biegowa', 'AWD', 'suv', '5UX', '/assets/aistudio/1796409333200_c1b7b803.jpg'],

  // =========================================================================
  // 3. MERCEDES-BENZ (31–45)
  // =========================================================================
  [31, 3, 'Mercedes-Benz', 'C-Class W202', 'C36 AMG, C43 AMG', '06/1999', 34900, 256000, 4266, 306, 'Benzyna', 'Automatyczna 5G-Tronic', 'RWD', 'sedan', 'WDB', '/assets/aistudio/1796409326029_83be8425.jpg'],
  [32, 3, 'Mercedes-Benz', 'C-Class W203', 'C32 AMG, C55 AMG', '08/2005', 32900, 235000, 5439, 367, 'Benzyna', 'Automatyczna 5G-Tronic', 'RWD', 'sedan', 'WDB', '/assets/aistudio/1796409326029_83be8425.jpg'],
  [33, 3, 'Mercedes-Benz', 'C-Class W204', 'C63 AMG', '04/2012', 99900, 169000, 6208, 457, 'Benzyna', 'Automatyczna AMG Speedshift MCT 7', 'RWD', 'sedan', 'WDD', '/assets/cars/rental_amg_c63.jpg'],
  [34, 3, 'Mercedes-Benz', 'C-Class W205', 'C43 AMG, C63 AMG, C63 S', '05/2018', 179900, 115000, 3982, 510, 'Benzyna', 'Automatyczna AMG Speedshift MCT 9', 'RWD', 'sedan', 'WDD', '/assets/cars/rental_amg_c63.jpg'],
  [35, 3, 'Mercedes-Benz', 'C-Class W206', 'C43 AMG, C63 S E Performance', '02/2024', 289900, 28000, 1991, 680, 'Hybryda', 'Automatyczna AMG Speedshift MCT 9', 'AWD', 'sedan', 'W1K', '/assets/cars/rental_amg_c63.jpg'],
  [36, 3, 'Mercedes-Benz', 'E-Class W210', 'E55 AMG', '09/2001', 34900, 270000, 5439, 354, 'Benzyna', 'Automatyczna 5G-Tronic', 'RWD', 'sedan', 'WDB', '/assets/aistudio/1796409326029_83be8425.jpg'],
  [37, 3, 'Mercedes-Benz', 'E-Class W211', 'E55 AMG, E63 AMG', '07/2008', 59900, 215000, 6208, 514, 'Benzyna', 'Automatyczna 7G-Tronic', 'RWD', 'sedan', 'WDB', '/assets/aistudio/1796409326029_83be8425.jpg'],
  [38, 3, 'Mercedes-Benz', 'E-Class W212', 'E63 AMG, E63 S', '06/2015', 119900, 158000, 5461, 585, 'Benzyna', 'Automatyczna AMG Speedshift MCT 7', 'AWD', 'sedan', 'WDD', '/assets/aistudio/1796409326029_83be8425.jpg'],
  [39, 3, 'Mercedes-Benz', 'E-Class W213', 'E53 AMG, E63 S', '08/2020', 229900, 99000, 3982, 612, 'Benzyna', 'Automatyczna AMG Speedshift MCT 9', 'AWD', 'sedan', 'W1K', '/assets/aistudio/1796409326029_83be8425.jpg'],
  [40, 3, 'Mercedes-Benz', 'A-Class W176', 'A45 AMG', '03/2016', 99900, 143000, 1991, 381, 'Benzyna', 'Automatyczna AMG Speedshift DCT 7', 'AWD', 'hatchback', 'WDD', '/assets/cars/rental_amg_a45s.jpg'],
  [41, 3, 'Mercedes-Benz', 'A-Class W177', 'A35 AMG, A45 S AMG', '05/2022', 179900, 62000, 1991, 421, 'Benzyna', 'Automatyczna AMG Speedshift DCT 8', 'AWD', 'hatchback', 'W1K', '/assets/cars/rental_amg_a45s.jpg'],
  [42, 3, 'Mercedes-Benz', 'CLA', '45 AMG, CLA 45 S AMG', '04/2021', 169900, 87000, 1991, 421, 'Benzyna', 'Automatyczna AMG Speedshift DCT 8', 'AWD', 'coupe', 'W1K', '/assets/cars/rental_amg_a35.jpg'],
  [43, 3, 'Mercedes-Benz', 'CLS', '55 AMG, CLS 63 AMG', '05/2009', 69900, 196000, 6208, 514, 'Benzyna', 'Automatyczna 7G-Tronic', 'RWD', 'coupe', 'WDD', '/assets/aistudio/1796409326029_83be8425.jpg'],
  [44, 3, 'Mercedes-Benz', 'S-Class W220', 'S55 AMG, S65 AMG', '10/2004', 44900, 245000, 5439, 500, 'Benzyna', 'Automatyczna 5G-Tronic', 'RWD', 'sedan', 'WDB', '/assets/aistudio/1796409326029_83be8425.jpg'],
  [45, 3, 'Mercedes-Benz', 'G-Class', 'G55 AMG, G63 AMG', '09/2017', 399900, 125000, 5461, 571, 'Benzyna', 'Automatyczna AMG Speedshift Plus 7', 'AWD', 'boxy_suv', 'WDB'],

  // =========================================================================
  // 4. AUDI (46–60)
  // =========================================================================
  [46, 4, 'Audi', 'A3 8L', 'S3, 1.8T', '04/2002', 19900, 239000, 1781, 225, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'hatchback', 'WAU'],
  [47, 4, 'Audi', 'A3 8P', 'S3, RS3', '06/2012', 49900, 184000, 2480, 340, 'Benzyna', 'Automatyczna S tronic 7-biegowa', 'AWD', 'hatchback', 'WAU', '/assets/cars/rental_audi_rs3.jpg'],
  [48, 4, 'Audi', 'A3 8V', 'S3, RS3', '08/2018', 119900, 115000, 2480, 400, 'Benzyna', 'Automatyczna S tronic 7-biegowa', 'AWD', 'hatchback', 'WAU', '/assets/cars/rental_audi_rs3.jpg'],
  [49, 4, 'Audi', 'A3 8Y', 'S3, RS3', '04/2023', 239900, 39000, 2480, 400, 'Benzyna', 'Automatyczna S tronic 7-biegowa', 'AWD', 'hatchback', 'WAU', '/assets/cars/rental_audi_rs3.jpg'],
  [50, 4, 'Audi', 'A4 B5', 'S4, RS4', '09/2000', 39900, 260000, 2671, 265, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'WAU'],
  [51, 4, 'Audi', 'A4 B6', 'S4, RS4', '07/2004', 34900, 238000, 4163, 344, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'WAU'],
  [52, 4, 'Audi', 'A4 B7', 'S4, RS4', '05/2007', 59900, 210000, 4163, 420, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'WUA'],
  [53, 4, 'Audi', 'A4 B8', 'S4, RS4', '06/2014', 79900, 182000, 2995, 333, 'Benzyna', 'Automatyczna S tronic 7-biegowa', 'AWD', 'sedan', 'WAU'],
  [54, 4, 'Audi', 'A4 B9', 'S4', '08/2019', 129900, 113000, 2995, 354, 'Benzyna', 'Automatyczna Tiptronic 8-biegowa', 'AWD', 'sedan', 'WAU'],
  [55, 4, 'Audi', 'A5', 'S5, RS5', '03/2016', 119900, 148000, 4163, 450, 'Benzyna', 'Automatyczna S tronic 7-biegowa', 'AWD', 'coupe', 'WUA'],
  [56, 4, 'Audi', 'A6 C5', 'S6, RS6', '04/2003', 39900, 252000, 4172, 450, 'Benzyna', 'Automatyczna Tiptronic 5-biegowa', 'AWD', 'sedan', 'WUA', '/assets/cars/rental_audi_rs6.jpg'],
  [57, 4, 'Audi', 'A6 C6', 'S6, RS6', '06/2010', 69900, 205000, 4991, 580, 'Benzyna', 'Automatyczna Tiptronic 6-biegowa', 'AWD', 'sedan', 'WUA', '/assets/cars/rental_audi_rs6.jpg'],
  [58, 4, 'Audi', 'A6 C7', 'S6, RS6, RS6 Performance', '09/2016', 179900, 151000, 3993, 560, 'Benzyna', 'Automatyczna Tiptronic 8-biegowa', 'AWD', 'sedan', 'WUA', '/assets/cars/rental_audi_rs6.jpg'],
  [59, 4, 'Audi', 'A6 C8', 'S6', '04/2021', 179900, 98000, 2967, 344, 'Diesel', 'Automatyczna Tiptronic 8-biegowa', 'AWD', 'sedan', 'WAU', '/assets/cars/rental_audi_rs6.jpg'],
  [60, 4, 'Audi', 'TT 8J', 'TTS, TTRS', '07/2012', 64900, 165000, 2480, 340, 'Benzyna', 'Automatyczna S tronic 7-biegowa', 'AWD', 'coupe', 'TRU'],

  // =========================================================================
  // 5. RENAULT, PEUGEOT I CITROËN (61–75)
  // =========================================================================
  [61, 5, 'Renault', 'Clio II', 'RS 172, 182', '05/2004', 19900, 210000, 1998, 182, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'VF1', '/assets/aistudio/1796409276261_7d849ce4.jpg'],
  [62, 5, 'Renault', 'Clio III', 'RS 197, 200', '08/2011', 29900, 178000, 1998, 200, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'VF1', '/assets/aistudio/1796409276261_7d849ce4.jpg'],
  [63, 5, 'Renault', 'Clio IV', 'RS 200, Trophy', '06/2018', 64900, 108000, 1618, 220, 'Benzyna', 'Automatyczna EDC 6-biegowa', 'FWD', 'hatchback', 'VF1', '/assets/aistudio/1796409276261_7d849ce4.jpg'],
  [64, 5, 'Renault', 'Clio V', 'RS Line, E-Tech', '03/2022', 59900, 62000, 1598, 145, 'Hybryda', 'Automatyczna Multi-Mode', 'FWD', 'hatchback', 'VF1', '/assets/aistudio/1796409276261_7d849ce4.jpg'],
  [65, 5, 'Renault', 'Megane II', 'RS, R26, Trophy', '04/2008', 29900, 195000, 1998, 230, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'VF1', '/assets/aistudio/1796409298335_43184e75.jpg'],
  [66, 5, 'Renault', 'Megane III', 'RS 250, 265, 275 Trophy', '05/2015', 59900, 142000, 1998, 275, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'VF1', '/assets/aistudio/1796409298335_43184e75.jpg'],
  [67, 5, 'Renault', 'Megane IV', 'RS, Trophy, Trophy-R', '08/2020', 119900, 83000, 1798, 300, 'Benzyna', 'Automatyczna EDC 6-biegowa', 'FWD', 'hatchback', 'VF1', '/assets/aistudio/1796409298335_43184e75.jpg'],
  [68, 5, 'Renault', '5 GT Turbo', 'GT Turbo', '06/1989', 39900, 178000, 1397, 120, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'VF1'],
  [69, 5, 'Renault', '19', '16V', '04/1995', 14900, 230000, 1764, 137, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'VF1'],
  [70, 5, 'Peugeot', '106', 'Rallye, GTI/S16', '09/2001', 22900, 198000, 1587, 120, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'VF3', '/assets/aistudio/1796409278056_7f142fd5.jpg'],
  [71, 5, 'Peugeot', '206', 'GTI, RC, GT', '06/2006', 19900, 204000, 1997, 177, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'VF3', '/assets/aistudio/1796409278056_7f142fd5.jpg'],
  [72, 5, 'Peugeot', '207', 'GTI, RC', '07/2011', 25900, 165000, 1598, 175, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'VF3', '/assets/aistudio/1796409278056_7f142fd5.jpg'],
  [73, 5, 'Peugeot', '208', 'GTI, GTI by Peugeot Sport', '04/2018', 49900, 113000, 1598, 208, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'VF3', '/assets/aistudio/1796409278056_7f142fd5.jpg'],
  [74, 5, 'Peugeot', '308', 'GTI 250, 270', '05/2019', 69900, 94000, 1598, 272, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'VF3'],
  [75, 5, 'Citroën', 'Saxo / C2', 'Saxo VTS, C2 VTS', '06/2005', 17900, 199000, 1587, 125, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'VF7', '/assets/aistudio/1796409279350_0042b819.jpg'],

  // =========================================================================
  // 6. FORD, OPEL I SEAT (76–90)
  // =========================================================================
  [76, 6, 'Ford', 'Fiesta', 'ST150, ST180, ST200', '05/2016', 44900, 125000, 1596, 182, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'WF0', '/assets/aistudio/1796409274973_c7d6de2c.jpg'],
  [77, 6, 'Ford', 'Fiesta ST', '1.5 EcoBoost', '07/2021', 79900, 68000, 1497, 200, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'WF0', '/assets/aistudio/1796409274973_c7d6de2c.jpg'],
  [78, 6, 'Ford', 'Focus Mk1', 'ST170, RS Mk1', '06/2004', 29900, 202000, 1988, 215, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'WF0', '/assets/aistudio/1796409296509_a8906d42.jpg'],
  [79, 6, 'Ford', 'Focus Mk2', 'ST Mk2, RS Mk2', '04/2010', 49900, 180000, 2521, 225, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'WF0', '/assets/aistudio/1796409296509_a8906d42.jpg'],
  [80, 6, 'Ford', 'Focus Mk3', 'ST Mk3, RS Mk3', '09/2017', 99900, 132000, 2261, 350, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'hatchback', 'WF0', '/assets/aistudio/1796409296509_a8906d42.jpg'],
  [81, 6, 'Ford', 'Focus ST Mk4', 'ST Mk4', '03/2022', 119900, 67000, 2261, 280, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'WF0', '/assets/aistudio/1796409296509_a8906d42.jpg'],
  [82, 6, 'Ford', 'Mondeo', 'ST220', '05/2006', 19900, 236000, 2967, 226, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'sedan', 'WF0'],
  [83, 6, 'Ford', 'Mustang', 'GT, Shelby GT350, GT500', '06/2017', 189900, 95000, 5038, 421, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', '1FA'],
  [84, 6, 'Opel', 'Astra G', 'OPC', '04/2003', 17900, 215000, 1998, 200, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'W0L', '/assets/aistudio/1796409272142_ccf9d5be.jpg'],
  [85, 6, 'Opel', 'Astra H', 'OPC', '05/2008', 29900, 187000, 1998, 240, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'W0L', '/assets/aistudio/1796409291335_70044e3c.jpg'],
  [86, 6, 'Opel', 'Astra J', 'OPC', '07/2014', 44900, 152000, 1998, 280, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'W0L', '/assets/aistudio/1796409291335_70044e3c.jpg'],
  [87, 6, 'Opel', 'Corsa', 'OPC, Nürburgring Edition', '04/2015', 39900, 139000, 1598, 207, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'W0L', '/assets/aistudio/1796409264341_1121fcd9.jpg'],
  [88, 6, 'Opel', 'Insignia', 'OPC', '05/2016', 54900, 164000, 2792, 325, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'W0L'],
  [89, 6, 'SEAT', 'Leon', 'Cupra R, Cupra 280, 290, 300', '07/2018', 79900, 126000, 1984, 300, 'Benzyna', 'Automatyczna DSG 6-biegowa', 'FWD', 'hatchback', 'VSS', '/assets/cars/rental_cupra_formentor.jpg'],
  [90, 6, 'SEAT', 'Ibiza', 'Cupra', '05/2016', 39900, 137000, 1798, 192, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'VSS'],

  // =========================================================================
  // 7. TOYOTA, HONDA, MAZDA, NISSAN I MITSUBISHI (91–110)
  // =========================================================================
  [91, 7, 'Toyota', 'Corolla AE86', 'GT, AE86', '06/1986', 49900, 210000, 1587, 130, 'Benzyna', 'Manualna 5-biegowa', 'RWD', 'coupe', 'JT2', '/assets/aistudio/1796409299621_77dc2aaa.jpg'],
  [92, 7, 'Toyota', 'Corolla', 'T-Sport', '05/2005', 19900, 218000, 1796, 192, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'JTD', '/assets/aistudio/1796409299621_77dc2aaa.jpg'],
  [93, 7, 'Toyota', 'GR Corolla', 'GR Corolla', '06/2024', 229900, 18000, 1618, 304, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'hatchback', 'JTD', '/assets/aistudio/1796409299621_77dc2aaa.jpg'],
  [94, 7, 'Toyota', 'Yaris', 'GRMN, GR Yaris', '04/2021', 139900, 48000, 1618, 261, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'hatchback', 'JTD', '/assets/aistudio/1796409280794_04b0ec14.jpg'],
  [95, 7, 'Toyota', 'Celica', 'GT-Four, GT', '05/2002', 39900, 194000, 1796, 192, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'coupe', 'JTD'],
  [96, 7, 'Toyota', 'Supra', 'MK3, MK4', '06/1998', 189900, 175000, 2997, 330, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'JT2'],
  [97, 7, 'Toyota', 'GR Supra', '3.0, A91', '08/2022', 219900, 52000, 2998, 340, 'Benzyna', 'Automatyczna 8-biegowa', 'RWD', 'coupe', 'WZ1'],
  [98, 7, 'Honda', 'Civic EK9', 'VTi, Type R EK9', '06/1999', 49900, 220000, 1595, 185, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'JHM', '/assets/aistudio/1796409282017_5b2e94e7.jpg'],
  [99, 7, 'Honda', 'Civic Type R EP3', 'EP3', '07/2005', 44900, 196000, 1998, 200, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'SHH', '/assets/aistudio/1796409282017_5b2e94e7.jpg'],
  [100, 7, 'Honda', 'Civic Type R FN2', 'FN2', '04/2010', 39900, 180000, 1998, 201, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'SHH', '/assets/aistudio/1796409282017_5b2e94e7.jpg'],
  [101, 7, 'Honda', 'Civic Type R FK2', 'FK2', '05/2016', 119900, 113000, 1996, 310, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'SHH', '/assets/aistudio/1796409282017_5b2e94e7.jpg'],
  [102, 7, 'Honda', 'Civic Type R FK8', 'FK8', '08/2020', 169900, 68000, 1996, 320, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'SHH', '/assets/aistudio/1796409282017_5b2e94e7.jpg'],
  [103, 7, 'Honda', 'Civic Type R FL5', 'FL5', '03/2024', 239900, 17000, 1996, 329, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'JHM', '/assets/aistudio/1796409282017_5b2e94e7.jpg'],
  [104, 7, 'Honda', 'Integra Type R', 'DC2, DC5', '06/2004', 79900, 190000, 1998, 220, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'coupe', 'JHM'],
  [105, 7, 'Honda', 'S2000', 'S2000', '07/2006', 99900, 163000, 1997, 240, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'JHM'],
  [106, 7, 'Mazda', 'MX-5', 'NA, NB, NC, ND', '05/2018', 69900, 89000, 1998, 184, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'JMZ'],
  [107, 7, 'Mazda', 'RX-7 FD', 'FD3S Twin-Turbo', '06/2001', 119900, 145000, 1308, 280, 'Benzyna', 'Manualna 5-biegowa', 'RWD', 'coupe', 'JMZ'],
  [108, 7, 'Nissan', '350Z / 370Z', '350Z, 370Z Nismo', '04/2015', 99900, 122000, 3696, 344, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'JN1'],
  [109, 7, 'Nissan', 'Skyline GT-R', 'R32, R33, R34', '06/2000', 299900, 155000, 2568, 280, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'coupe', 'BNR'],
  [110, 7, 'Mitsubishi', 'Lancer Evolution', 'VI, VIII, IX, X', '05/2015', 149900, 135000, 1998, 295, 'Benzyna', 'Manualna 5-biegowa', 'AWD', 'sedan', 'JA3'],

  // =========================================================================
  // 8. FIAT, ALFA ROMEO, VOLVO, SAAB I MINI (111–130)
  // =========================================================================
  [111, 8, 'Fiat', 'Uno Turbo i.e.', 'Turbo i.e.', '06/1994', 19900, 195000, 1372, 118, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'ZFA', '/assets/aistudio/1796409262913_e1eb0612.jpg'],
  [112, 8, 'Fiat', 'Punto', 'GT, HGT', '05/2002', 17900, 210000, 1747, 131, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'ZFA', '/assets/aistudio/1796409268326_74a04343.jpg'],
  [113, 8, 'Fiat', 'Grande Punto Abarth', 'Abarth', '06/2009', 29900, 169000, 1368, 155, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'ZFA', '/assets/aistudio/1796409268326_74a04343.jpg'],
  [114, 8, 'Abarth', '500 / 595 / 695', '500, 595 Competizione, 695 Biposto', '05/2018', 59900, 85000, 1368, 180, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'ZFA'],
  [115, 8, 'Alfa Romeo', '145 QV', 'Quadrifoglio Verde', '04/2000', 14900, 220000, 1970, 155, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'ZAR'],
  [116, 8, 'Alfa Romeo', '147 GTA', 'GTA 3.2 V6', '06/2005', 39900, 190000, 3179, 250, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'ZAR'],
  [117, 8, 'Alfa Romeo', '156 GTA', 'GTA 3.2 V6', '05/2004', 34900, 202000, 3179, 250, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'sedan', 'ZAR'],
  [118, 8, 'Alfa Romeo', '159 / Brera', '159 TBi, Brera 3.2', '06/2011', 39900, 177000, 1742, 200, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'sedan', 'ZAR'],
  [119, 8, 'Alfa Romeo', 'Giulietta', 'QV, Veloce', '05/2018', 59900, 115000, 1742, 240, 'Benzyna', 'Automatyczna TCT 6-biegowa', 'FWD', 'hatchback', 'ZAR'],
  [120, 8, 'Alfa Romeo', 'Giulia Quadrifoglio', 'Quadrifoglio 2.9 V6', '08/2020', 219900, 72000, 2891, 510, 'Benzyna', 'Automatyczna ZF 8-biegowa', 'RWD', 'sedan', 'ZAR'],
  [121, 8, 'Volvo', '850', 'T-5R, R', '06/1996', 39900, 265000, 2319, 240, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', 'YV1', '/assets/aistudio/1796409305132_8feeeeee.jpg'],
  [122, 8, 'Volvo', 'S60 R', 'R AWD', '05/2007', 34900, 218000, 2521, 300, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'YV1', '/assets/aistudio/1796409305132_8feeeeee.jpg'],
  [123, 8, 'Volvo', 'V70 R', 'R AWD', '04/2006', 39900, 230000, 2521, 300, 'Benzyna', 'Automatyczna Geartronic 6-biegowa', 'AWD', 'sedan', 'YV1', '/assets/aistudio/1796409305132_8feeeeee.jpg'],
  [124, 8, 'Volvo', 'S60 Polestar', 'Polestar', '06/2018', 129900, 103000, 1969, 367, 'Benzyna', 'Automatyczna Geartronic 8-biegowa', 'AWD', 'sedan', 'YV1', '/assets/aistudio/1796409305132_8feeeeee.jpg'],
  [125, 8, 'Saab', '9-3', 'Viggen, Aero', '05/2003', 24900, 218000, 2290, 225, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', 'YS3'],
  [126, 8, 'Saab', '9-5', 'Aero', '06/2008', 22900, 229000, 2290, 260, 'Benzyna', 'Automatyczna 5-biegowa', 'FWD', 'sedan', 'YS3'],
  [127, 8, 'MINI', 'Cooper S R53', 'R53, John Cooper Works', '05/2006', 29900, 185000, 1598, 170, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'WMW'],
  [128, 8, 'MINI', 'Cooper S R56', 'R56, JCW', '04/2012', 39900, 155000, 1598, 211, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'WMW'],
  [129, 8, 'MINI', 'Cooper S F56', 'F56, JCW', '07/2019', 89900, 83000, 1998, 231, 'Benzyna', 'Automatyczna Steptronic 8-biegowa', 'FWD', 'hatchback', 'WMW'],
  [130, 8, 'MINI', 'JCW GP', 'GP3 Limited', '05/2021', 149900, 42000, 1998, 306, 'Benzyna', 'Automatyczna Steptronic 8-biegowa', 'FWD', 'hatchback', 'WMW'],

  // =========================================================================
  // 9. PORSCHE, CHEVROLET, DODGE, SUBARU I INNE SPORTOWE (131–150)
  // =========================================================================
  [131, 9, 'Porsche', '911 993', 'Carrera, Turbo', '06/1997', 299900, 165000, 3600, 285, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'supercar', 'WP0', '/assets/aistudio/1796409331415_1fae0c10.jpg'],
  [132, 9, 'Porsche', '911 996', 'Carrera, Turbo, GT3', '05/2004', 179900, 149000, 3596, 320, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'supercar', 'WP0', '/assets/aistudio/1796409331415_1fae0c10.jpg'],
  [133, 9, 'Porsche', '911 997', 'Carrera S, Turbo, GT3, GT2', '06/2009', 299900, 115000, 3800, 385, 'Benzyna', 'Automatyczna PDK 7-biegowa', 'RWD', 'supercar', 'WP0', '/assets/aistudio/1796409331415_1fae0c10.jpg'],
  [134, 9, 'Porsche', '911 991', 'Carrera S, GTS, Turbo S, GT3 RS', '07/2017', 479900, 78000, 3800, 500, 'Benzyna', 'Automatyczna PDK 7-biegowa', 'AWD', 'supercar', 'WP0', '/assets/aistudio/1796409331415_1fae0c10.jpg'],
  [135, 9, 'Porsche', '911 992', 'Carrera GTS, Turbo S, GT3', '04/2023', 699900, 25000, 3745, 650, 'Benzyna', 'Automatyczna PDK 8-biegowa', 'AWD', 'supercar', 'WP0', '/assets/aistudio/1796409331415_1fae0c10.jpg'],
  [136, 9, 'Porsche', 'Cayman', 'S, GTS, GT4', '06/2018', 249900, 81000, 3436, 340, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'WP0', '/assets/aistudio/1796409331415_1fae0c10.jpg'],
  [137, 9, 'Porsche', 'Boxster', 'S, GTS, Spyder', '05/2016', 189900, 102000, 3436, 330, 'Benzyna', 'Automatyczna PDK 7-biegowa', 'RWD', 'coupe', 'WP0', '/assets/aistudio/1796409331415_1fae0c10.jpg'],
  [138, 9, 'Porsche', 'Panamera', 'GTS, Turbo, Turbo S', '06/2017', 229900, 126000, 3996, 550, 'Benzyna', 'Automatyczna PDK 8-biegowa', 'AWD', 'sedan', 'WP0', '/assets/cars/rental_porsche_macan_gts.jpg'],
  [139, 9, 'Chevrolet', 'Corvette C5', 'C5, Z06', '06/2003', 99900, 120000, 5665, 405, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'supercar', '1G1'],
  [140, 9, 'Chevrolet', 'Corvette C6', 'Z06, ZR1', '05/2011', 179900, 89000, 7011, 512, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'supercar', '1G1'],
  [141, 9, 'Chevrolet', 'Corvette C7', 'Z06, Grand Sport', '06/2018', 249900, 65000, 6162, 659, 'Benzyna', 'Automatyczna 8-biegowa', 'RWD', 'supercar', '1G1'],
  [142, 9, 'Dodge', 'Challenger', 'R/T, SRT Hellcat, Demon', '05/2018', 229900, 78000, 6166, 717, 'Benzyna', 'Automatyczna TorqueFlite 8-biegowa', 'RWD', 'coupe', '2C3'],
  [143, 9, 'Dodge', 'Charger', 'SRT Hellcat, Scat Pack', '06/2019', 199900, 90000, 6417, 492, 'Benzyna', 'Automatyczna TorqueFlite 8-biegowa', 'RWD', 'sedan', '2C3'],
  [144, 9, 'Subaru', 'Impreza', 'WRX, STI', '05/2010', 69900, 177000, 2457, 300, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'JF1'],
  [145, 9, 'Subaru', 'WRX STI VA', 'VA STI', '06/2018', 149900, 92000, 2457, 300, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'JF1'],
  [146, 9, 'Subaru', 'BRZ', 'BRZ, tS', '07/2020', 89900, 68000, 1998, 200, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', 'JF1'],
  [147, 9, 'Nissan', '200SX', 'S13, S14', '05/1998', 49900, 220000, 1998, 200, 'Benzyna', 'Manualna 5-biegowa', 'RWD', 'coupe', 'JN1'],
  [148, 9, 'Lexus', 'IS F', 'IS F 5.0 V8', '06/2011', 89900, 165000, 4969, 423, 'Benzyna', 'Automatyczna 8-biegowa', 'RWD', 'sedan', 'JTH'],
  [149, 9, 'Lexus', 'RC F', 'RC F 5.0 V8', '05/2018', 189900, 74000, 4969, 464, 'Benzyna', 'Automatyczna 8-biegowa', 'RWD', 'coupe', 'JTH'],
  [150, 9, 'Lexus', 'LFA', '4.8 V10 Limited', '06/2012', 3499000, 18000, 4805, 560, 'Benzyna', 'Automatyczna ASG 6-biegowa', 'RWD', 'supercar', 'JTH'],

  // =========================================================================
  // 10. KLASYKI I ZWYKŁE SAMOCHODY UŻYWANE (151–200)
  // =========================================================================
  [151, 10, 'Fiat', '126p', 'Maluch', '06/1998', 9900, 95000, 652, 24, 'Benzyna', 'Manualna 4-biegowa', 'RWD', 'hatchback', 'SUP'],
  [152, 10, 'Fiat', 'Cinquecento', 'Sporting', '05/1997', 7900, 160000, 1108, 54, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'ZFA', '/assets/aistudio/1796409257590_e4494bfd.jpg'],
  [153, 10, 'Fiat', 'Seicento', 'Sporting', '06/2002', 6900, 175000, 1108, 54, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'ZFA', '/assets/aistudio/1796409256185_a422ca41.jpg'],
  [154, 10, 'Fiat', 'Panda', '100HP', '05/2008', 15900, 166000, 1368, 100, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'ZFA', '/assets/aistudio/1796409285093_ce54a262.jpg'],
  [155, 10, 'Fiat', 'Bravo', 'HGT', '04/2001', 9900, 190000, 1998, 155, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'ZFA'],
  [156, 10, 'Opel', 'Corsa B', 'GSi', '05/1998', 9900, 195000, 1598, 106, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'W0L', '/assets/aistudio/1796409264341_1121fcd9.jpg'],
  [157, 10, 'Opel', 'Kadett', 'GSi', '06/1991', 19900, 220000, 1998, 150, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'W0L'],
  [158, 10, 'Opel', 'Calibra', 'Turbo, V6', '05/1997', 24900, 215000, 1998, 204, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'coupe', 'W0L'],
  [159, 10, 'Opel', 'Vectra', 'OPC', '06/2007', 29900, 195000, 2792, 280, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'sedan', 'W0L'],
  [160, 10, 'Opel', 'Omega', 'MV6', '05/2000', 14900, 240000, 2962, 211, 'Benzyna', 'Automatyczna 4-biegowa', 'RWD', 'sedan', 'W0L'],
  [161, 10, 'Ford', 'Escort', 'RS Cosworth', '06/1995', 149900, 160000, 1993, 227, 'Benzyna', 'Manualna 5-biegowa', 'AWD', 'hatchback', 'WF0'],
  [162, 10, 'Ford', 'Sierra', 'Cosworth', '05/1990', 99900, 185000, 1993, 220, 'Benzyna', 'Manualna 5-biegowa', 'AWD', 'sedan', 'WF0'],
  [163, 10, 'Ford', 'Puma', 'ST-Line', '06/2021', 69900, 74000, 999, 125, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'suv', 'WF0'],
  [164, 10, 'Ford', 'Ka', 'Standard', '05/2005', 5900, 180000, 1297, 60, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'WF0'],
  [165, 10, 'Ford', 'Fusion', 'Standard', '06/2008', 11900, 165000, 1388, 80, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'WF0'],
  [166, 10, 'Renault', 'Twingo I', 'Standard', '05/1998', 5900, 180000, 1149, 58, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'VF1', '/assets/aistudio/1796409265718_20136da4.jpg'],
  [167, 10, 'Renault', '19 Chamade', 'Chamade', '06/1995', 7900, 210000, 1721, 90, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', 'VF1'],
  [168, 10, 'Renault', 'Laguna II', 'GT', '05/2007', 12900, 220000, 1998, 205, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'sedan', 'VF1'],
  [169, 10, 'Renault', 'Scenic II', 'Standard', '06/2008', 11900, 200000, 1598, 112, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'suv', 'VF1'],
  [170, 10, 'Renault', 'Espace IV', 'Standard', '05/2012', 19900, 235000, 1995, 150, 'Diesel', 'Manualna 6-biegowa', 'FWD', 'boxy_suv', 'VF1'],
  [171, 10, 'Skoda', 'Felicia', 'Standard', '06/1999', 5900, 180000, 1289, 68, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'TMB', '/assets/aistudio/1796409267010_0c607865.jpg'],
  [172, 10, 'Skoda', 'Fabia I', 'RS', '05/2006', 15900, 205000, 1896, 130, 'Diesel', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'TMB', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [173, 10, 'Skoda', 'Fabia II', 'RS', '06/2012', 29900, 165000, 1390, 180, 'Benzyna', 'Automatyczna DSG 7-biegowa', 'FWD', 'hatchback', 'TMB', '/assets/aistudio/1796409283825_79cb92ce.jpg'],
  [174, 10, 'Skoda', 'Octavia I', 'RS', '05/2005', 17900, 220000, 1781, 180, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', 'TMB', '/assets/aistudio/1796409303905_9ccc9e83.jpg'],
  [175, 10, 'Skoda', 'Octavia II', 'RS', '06/2012', 29900, 190000, 1984, 200, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'sedan', 'TMB', '/assets/aistudio/1796409303905_9ccc9e83.jpg'],
  [176, 10, 'Skoda', 'Octavia III', 'RS 230, RS 245', '05/2018', 79900, 130000, 1984, 245, 'Benzyna', 'Automatyczna DSG 7-biegowa', 'FWD', 'sedan', 'TMB', '/assets/aistudio/1796409303905_9ccc9e83.jpg'],
  [177, 10, 'Skoda', 'Superb II', '3.6 V6', '06/2013', 39900, 200000, 3597, 260, 'Benzyna', 'Automatyczna DSG 6-biegowa', 'AWD', 'sedan', 'TMB'],
  [178, 10, 'Skoda', 'Superb III', 'Sportline', '05/2020', 89900, 112000, 1984, 272, 'Benzyna', 'Automatyczna DSG 7-biegowa', 'AWD', 'sedan', 'TMB'],
  [179, 10, 'Toyota', 'Avensis T25', 'Standard', '06/2007', 13900, 220000, 1794, 129, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', 'SB1'],
  [180, 10, 'Toyota', 'Auris', 'Hybrid', '05/2015', 39900, 145000, 1798, 136, 'Hybryda', 'Automatyczna e-CVT', 'FWD', 'hatchback', 'SB1'],
  [181, 10, 'Toyota', 'Prius III', 'Hybrid', '06/2012', 29900, 190000, 1798, 136, 'Hybryda', 'Automatyczna e-CVT', 'FWD', 'hatchback', 'JTD'],
  [182, 10, 'Toyota', 'RAV4 III', 'Standard', '05/2010', 29900, 210000, 1998, 158, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'suv', 'JTM'],
  [183, 10, 'Honda', 'Accord VII', 'Type S', '06/2007', 23900, 205000, 2354, 190, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'sedan', 'JHM', '/assets/aistudio/1796409301450_ff450939.jpg'],
  [184, 10, 'Honda', 'Jazz II', 'Standard', '05/2011', 19900, 155000, 1339, 99, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'LUC'],
  [185, 10, 'Mazda', '3 MPS', 'MPS', '06/2012', 39900, 175000, 2261, 260, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'JMZ', '/assets/aistudio/1796409302667_0c696236.jpg'],
  [186, 10, 'Mazda', '6 MPS', 'MPS AWD', '05/2007', 24900, 205000, 2261, 260, 'Benzyna', 'Manualna 6-biegowa', 'AWD', 'sedan', 'JMZ'],
  [187, 10, 'Nissan', 'Micra K11', 'Standard', '06/2001', 6900, 165000, 998, 54, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'SJN'],
  [188, 10, 'Nissan', 'Almera N16', 'Standard', '05/2005', 8900, 195000, 1498, 98, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'SJN'],
  [189, 10, 'Nissan', 'Primera P12', 'Standard', '06/2007', 10900, 210000, 1769, 116, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', 'SJN'],
  [190, 10, 'Mitsubishi', 'Colt CZT', 'CZT Turbo', '05/2008', 19900, 155000, 1468, 150, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'XMC'],
  [191, 10, 'Mitsubishi', 'Galant', 'VR-4', '06/1998', 34900, 215000, 2498, 280, 'Benzyna', 'Manualna 5-biegowa', 'AWD', 'sedan', 'JMJ'],
  [192, 10, 'Kia', 'Ceed GT', 'GT', '05/2017', 54900, 125000, 1591, 204, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'U5Y'],
  [193, 10, 'Hyundai', 'i30 N', 'Performance', '06/2020', 99900, 88000, 1998, 275, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'TMA'],
  [194, 10, 'Hyundai', 'Coupe GK', 'GK', '05/2008', 19900, 175000, 1975, 143, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'coupe', 'KMH'],
  [195, 10, 'Dacia', 'Logan MCV', 'MCV', '06/2014', 19900, 185000, 898, 90, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'sedan', 'UU1'],
  [196, 10, 'Dacia', 'Duster', '4x4', '05/2018', 49900, 120000, 1461, 110, 'Diesel', 'Manualna 6-biegowa', 'AWD', 'suv', 'VF1'],
  [197, 10, 'Suzuki', 'Swift Sport', 'Sport', '06/2019', 49900, 82000, 1373, 140, 'Benzyna', 'Manualna 6-biegowa', 'FWD', 'hatchback', 'JS2'],
  [198, 10, 'Suzuki', 'Jimny', '4x4', '05/2017', 49900, 115000, 1328, 85, 'Benzyna', 'Manualna 5-biegowa', 'AWD', 'boxy_suv', 'JSA'],
  [199, 10, 'Chevrolet', 'Camaro SS', 'SS 6.2 V8', '06/2015', 129900, 105000, 6162, 432, 'Benzyna', 'Manualna 6-biegowa', 'RWD', 'coupe', '2G1'],
  [200, 10, 'Chevrolet', 'Spark', 'Standard', '05/2013', 15900, 140000, 995, 68, 'Benzyna', 'Manualna 5-biegowa', 'FWD', 'hatchback', 'KL1'],
];

function slugifyId(num: number, brand: string, model: string): string {
  const clean = `${brand}_${model}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `auc_${String(num).padStart(3, '0')}_${clean}`;
}

export const AUCTION_200_CATALOG: AuctionCatalogVehicleDef[] = RAW_200_ENTRIES.map(
  ([
    num,
    category,
    brand,
    model,
    variantsLabel,
    productionDate,
    pricePln,
    mileageKm,
    defaultDisplacementCc,
    defaultHp,
    defaultFuel,
    defaultGearbox,
    defaultDrive,
    bodyType,
    wmi,
    photoUrl,
  ]) => {
    const [mStr, yStr] = productionDate.split('/');
    const productionMonth = Math.max(1, Math.min(12, Number(mStr) || 6));
    const productionYear = Number(yStr) || 2010;
    const variants = variantsLabel
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      num,
      id: slugifyId(num, brand, model),
      category,
      brand,
      model,
      variantsLabel,
      productionDate,
      productionMonth,
      productionYear,
      pricePln,
      mileageKm,
      bodyType,
      wmi,
      photoUrl,
      defaultDisplacementCc,
      defaultHp,
      defaultFuel,
      defaultGearbox,
      defaultDrive,
      variants: variants.length > 0 ? variants : ['Standard'],
    };
  }
);

export function getAuctionCatalogByNum(num: number): AuctionCatalogVehicleDef | undefined {
  return AUCTION_200_CATALOG.find((v) => v.num === num);
}

export function getAuctionCategoryById(id: AuctionCategoryId): AuctionCategoryDef {
  return AUCTION_CATEGORIES.find((c) => c.id === id) ?? AUCTION_CATEGORIES[0];
}
