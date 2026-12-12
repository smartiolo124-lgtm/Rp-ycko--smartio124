import { addDaysISO, diffDaysISO, formatPLN } from './catalog';
import type {
  BankTransaction,
  BackpackItemStack,
  LifeEventItem,
  SaveGame,
  TransactionCategory,
} from './types';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================================
// 1. TYPES & CATALOG DEFINITIONS
// ============================================================================

export type MedicationCategoryId =
  | 'painkillers'
  | 'cold_fever'
  | 'allergy'
  | 'stomach'
  | 'eye_drops'
  | 'sleep'
  | 'psychiatric';

export type PlayerSymptomId =
  | 'headache'
  | 'cold_fever'
  | 'allergy'
  | 'stomach_ache'
  | 'eye_strain'
  | 'insomnia'
  | 'anxiety_episode';

export type SpecialistType = 'gp' | 'psychologist' | 'psychiatrist';

export interface MedicationCategoryMeta {
  id: MedicationCategoryId;
  label: string;
  shortLabel: string;
  icon: string;
  symptomId: PlayerSymptomId;
  symptomLabel: string;
}

export const MEDICATION_CATEGORIES: MedicationCategoryMeta[] = [
  {
    id: 'painkillers',
    label: 'Przeciwbólowe',
    shortLabel: 'Ból',
    icon: '💊',
    symptomId: 'headache',
    symptomLabel: 'Ból głowy i napięcie mięśni',
  },
  {
    id: 'cold_fever',
    label: 'Przeziębienie i gorączka',
    shortLabel: 'Przeziębienie',
    icon: '🤒',
    symptomId: 'cold_fever',
    symptomLabel: 'Gorączka i infekcja sezonowa',
  },
  {
    id: 'allergy',
    label: 'Alergia',
    shortLabel: 'Alergia',
    icon: '🤧',
    symptomId: 'allergy',
    symptomLabel: 'Katar sienny i reakcja alergiczna',
  },
  {
    id: 'stomach',
    label: 'Problemy żołądkowe',
    shortLabel: 'Żołądek',
    icon: '🫧',
    symptomId: 'stomach_ache',
    symptomLabel: 'Ból żołądka i niestrawność',
  },
  {
    id: 'eye_drops',
    label: 'Krople do oczu',
    shortLabel: 'Oczy',
    icon: '👁️',
    symptomId: 'eye_strain',
    symptomLabel: 'Podrażnienie i zmęczenie oczu',
  },
  {
    id: 'sleep',
    label: 'Problemy ze snem',
    shortLabel: 'Sen',
    icon: '🌙',
    symptomId: 'insomnia',
    symptomLabel: 'Bezsenność i zaburzenia snu',
  },
  {
    id: 'psychiatric',
    label: 'Leki psychiatryczne',
    shortLabel: 'Psychiatria',
    icon: '🧠',
    symptomId: 'anxiety_episode',
    symptomLabel: 'Przewlekły lęk i obniżony nastrój',
  },
];

export interface MedicationSpec {
  id: string;
  name: string;
  category: MedicationCategoryId;
  categoryLabel: string;
  price: number;
  icon: string;
  requiresPrescription: boolean;
  prescriberTypes: SpecialistType[];
  baseStock: number;
  dailyDoseLimit: number;
  cooldownMinutes: number;
  description: string;
  effectSummary: string;
  relievesSymptom: PlayerSymptomId;
  symptomReliefPower: number; // 1..100 how much of symptom severity it clears
  stressDelta: number;
  anxietyDelta: number;
  energyDelta: number;
  restDelta: number;
  happinessDelta: number;
}

export const MEDICATIONS_CATALOG: MedicationSpec[] = [
  // 1. PRZECIWBÓLOWE (5)
  {
    id: 'med_ibuprom_max',
    name: 'Ibuprom Max Sprint 400 mg',
    category: 'painkillers',
    categoryLabel: 'Przeciwbólowe',
    price: 19,
    icon: '💊',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 14,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Szybko wchłanialne kapsułki przeciwzapalne i przeciwbólowe na ból głowy oraz mięśni.',
    effectSummary: 'Łagodzi ból głowy, stres -6',
    relievesSymptom: 'headache',
    symptomReliefPower: 75,
    stressDelta: -6,
    anxietyDelta: -1,
    energyDelta: 4,
    restDelta: 2,
    happinessDelta: 2,
  },
  {
    id: 'med_apap_extra',
    name: 'Apap Extra 500 mg + Kofeina',
    category: 'painkillers',
    categoryLabel: 'Przeciwbólowe',
    price: 16,
    icon: '💊',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 16,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Paracetamol z kofeiną poprawiający koncentrację i redukujący zmęczeniowy ból głowy.',
    effectSummary: 'Usuwa ból głowy, Energia +6',
    relievesSymptom: 'headache',
    symptomReliefPower: 65,
    stressDelta: -4,
    anxietyDelta: 0,
    energyDelta: 6,
    restDelta: 1,
    happinessDelta: 2,
  },
  {
    id: 'med_ketonal_active',
    name: 'Ketonal Active 50 mg',
    category: 'painkillers',
    categoryLabel: 'Przeciwbólowe',
    price: 26,
    icon: '💊',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 10,
    dailyDoseLimit: 2,
    cooldownMinutes: 240,
    description: 'Silny lek przeciwbólowy na ostre bóle kręgosłupa, zębów i migreny.',
    effectSummary: 'Silnie zwalcza ból głowy, stres -8',
    relievesSymptom: 'headache',
    symptomReliefPower: 92,
    stressDelta: -8,
    anxietyDelta: -2,
    energyDelta: 3,
    restDelta: 3,
    happinessDelta: 3,
  },
  {
    id: 'med_pyralgina_sprint',
    name: 'Pyralgina Sprint 500 mg',
    category: 'painkillers',
    categoryLabel: 'Przeciwbólowe',
    price: 21,
    icon: '💊',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 11,
    dailyDoseLimit: 2,
    cooldownMinutes: 240,
    description: 'Saszetki rozpuszczalne działające przeciwbólowo i lekko przeciwgorączkowo.',
    effectSummary: 'Usuwa ostry ból i napięcie',
    relievesSymptom: 'headache',
    symptomReliefPower: 85,
    stressDelta: -6,
    anxietyDelta: -2,
    energyDelta: 2,
    restDelta: 2,
    happinessDelta: 2,
  },
  {
    id: 'med_nimesil_rx',
    name: 'Nimesil Duo 100 mg (Recepta)',
    category: 'painkillers',
    categoryLabel: 'Przeciwbólowe',
    price: 38,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['gp'],
    baseStock: 6,
    dailyDoseLimit: 2,
    cooldownMinutes: 300,
    description: 'Silny lek przeciwzapalny na receptę zalecany przy ciężkich bólach i przeciążeniach.',
    effectSummary: 'Pełne ustąpienie bólu, stres -10',
    relievesSymptom: 'headache',
    symptomReliefPower: 100,
    stressDelta: -10,
    anxietyDelta: -3,
    energyDelta: 5,
    restDelta: 4,
    happinessDelta: 4,
  },

  // 2. PRZEZIĘBIENIE I GORĄCZKA (5)
  {
    id: 'med_gripex_hot',
    name: 'Gripex Hot Max (Saszetki)',
    category: 'cold_fever',
    categoryLabel: 'Przeziębienie i gorączka',
    price: 25,
    icon: '🤒',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 14,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Rozgrzewający napój na gorączkę, dreszcze, zatkany nos i rozbicie.',
    effectSummary: 'Obniża gorączkę, Energia +6',
    relievesSymptom: 'cold_fever',
    symptomReliefPower: 70,
    stressDelta: -5,
    anxietyDelta: 0,
    energyDelta: 6,
    restDelta: 4,
    happinessDelta: 3,
  },
  {
    id: 'med_theraflu_extragrip',
    name: 'Theraflu ExtraGRIP',
    category: 'cold_fever',
    categoryLabel: 'Przeziębienie i gorączka',
    price: 31,
    icon: '🤒',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 10,
    dailyDoseLimit: 2,
    cooldownMinutes: 240,
    description: 'Kompleksowy preparat na noc i dzień łagodzący katar, kaszel i ból mięśni.',
    effectSummary: 'Zwalcza objawy grypowe, sen +6',
    relievesSymptom: 'cold_fever',
    symptomReliefPower: 82,
    stressDelta: -6,
    anxietyDelta: -2,
    energyDelta: 4,
    restDelta: 6,
    happinessDelta: 3,
  },
  {
    id: 'med_fervex_forte',
    name: 'Fervex Forte Witamina C',
    category: 'cold_fever',
    categoryLabel: 'Przeziębienie i gorączka',
    price: 27,
    icon: '🍋',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 12,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Cytrynowy granulat z wysoką dawką witaminy C przeciw przeziębieniu.',
    effectSummary: 'Łagodzi przeziębienie i osłabienie',
    relievesSymptom: 'cold_fever',
    symptomReliefPower: 68,
    stressDelta: -4,
    anxietyDelta: 0,
    energyDelta: 5,
    restDelta: 3,
    happinessDelta: 2,
  },
  {
    id: 'med_neosine_duo',
    name: 'Neosine Duo 1000 mg + Cynk',
    category: 'cold_fever',
    categoryLabel: 'Przeziębienie i gorączka',
    price: 34,
    icon: '🛡️',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 8,
    dailyDoseLimit: 2,
    cooldownMinutes: 240,
    description: 'Preparat przeciwwirusowy wspierający odporność w trakcie infekcji górnych dróg oddechowych.',
    effectSummary: 'Hamuje infekcję, Energia +8',
    relievesSymptom: 'cold_fever',
    symptomReliefPower: 80,
    stressDelta: -5,
    anxietyDelta: -1,
    energyDelta: 8,
    restDelta: 4,
    happinessDelta: 3,
  },
  {
    id: 'med_azitrolek_rx',
    name: 'Azitrolek 500 mg Antybiotyk (Recepta)',
    category: 'cold_fever',
    categoryLabel: 'Przeziębienie i gorączka',
    price: 49,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['gp'],
    baseStock: 5,
    dailyDoseLimit: 1,
    cooldownMinutes: 480,
    description: 'Skoncentrowany antybiotyk na receptę od lekarza rodzinnego na silne infekcje i zapalenia.',
    effectSummary: 'Natychmiast leczy ciężką infekcję',
    relievesSymptom: 'cold_fever',
    symptomReliefPower: 100,
    stressDelta: -10,
    anxietyDelta: -3,
    energyDelta: 10,
    restDelta: 8,
    happinessDelta: 5,
  },

  // 3. ALERGIA (5)
  {
    id: 'med_allertec_wzf',
    name: 'Allertec WZF 10 mg',
    category: 'allergy',
    categoryLabel: 'Alergia',
    price: 15,
    icon: '🤧',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 15,
    dailyDoseLimit: 2,
    cooldownMinutes: 300,
    description: 'Cetyryzyna łagodząca kichanie, katar sienny i swędzenie skóry.',
    effectSummary: 'Znosi katar alergiczny i swędzenie',
    relievesSymptom: 'allergy',
    symptomReliefPower: 75,
    stressDelta: -4,
    anxietyDelta: 0,
    energyDelta: 2,
    restDelta: 2,
    happinessDelta: 2,
  },
  {
    id: 'med_claritine_allergy',
    name: 'Claritine Allergy (Loratadyna)',
    category: 'allergy',
    categoryLabel: 'Alergia',
    price: 22,
    icon: '🌼',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 12,
    dailyDoseLimit: 2,
    cooldownMinutes: 360,
    description: 'Tabletki przeciwhistaminowe niepowodujące senności w ciągu dnia.',
    effectSummary: 'Usuwa alergię bez senności',
    relievesSymptom: 'allergy',
    symptomReliefPower: 82,
    stressDelta: -5,
    anxietyDelta: -1,
    energyDelta: 4,
    restDelta: 2,
    happinessDelta: 3,
  },
  {
    id: 'med_hitaxa_fast',
    name: 'Hitaxa Fast 5 mg (Ulegające rozpadowi)',
    category: 'allergy',
    categoryLabel: 'Alergia',
    price: 24,
    icon: '💨',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 10,
    dailyDoseLimit: 2,
    cooldownMinutes: 360,
    description: 'Nowoczesna desloratadyna działająca przez 24h na pyłki, kurz i sierść.',
    effectSummary: 'Szybka ulga w alergii i wysypce',
    relievesSymptom: 'allergy',
    symptomReliefPower: 88,
    stressDelta: -6,
    anxietyDelta: -1,
    energyDelta: 4,
    restDelta: 3,
    happinessDelta: 3,
  },
  {
    id: 'med_zyrtec_ucb',
    name: 'Zyrtec UCB 10 mg',
    category: 'allergy',
    categoryLabel: 'Alergia',
    price: 20,
    icon: '🤧',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 11,
    dailyDoseLimit: 2,
    cooldownMinutes: 300,
    description: 'Sprawdzony preparat na sezonowe pylenie i pokrzywkę.',
    effectSummary: 'Redukuje objawy alergii',
    relievesSymptom: 'allergy',
    symptomReliefPower: 78,
    stressDelta: -4,
    anxietyDelta: 0,
    energyDelta: 2,
    restDelta: 2,
    happinessDelta: 2,
  },
  {
    id: 'med_rupafin_rx',
    name: 'Rupafin 10 mg Silny Przeciwalergiczny (Recepta)',
    category: 'allergy',
    categoryLabel: 'Alergia',
    price: 44,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['gp'],
    baseStock: 6,
    dailyDoseLimit: 1,
    cooldownMinutes: 480,
    description: 'Rupatadyna na receptę przy przewlekłej, ciężkiej alergii i obrzękach.',
    effectSummary: 'Całkowicie wycisza ostrą alergię',
    relievesSymptom: 'allergy',
    symptomReliefPower: 100,
    stressDelta: -8,
    anxietyDelta: -2,
    energyDelta: 5,
    restDelta: 4,
    happinessDelta: 4,
  },

  // 4. PROBLEMY ŻOŁĄDKOWE (5)
  {
    id: 'med_nospa_max',
    name: 'No-Spa Max 80 mg',
    category: 'stomach',
    categoryLabel: 'Problemy żołądkowe',
    price: 23,
    icon: '🫧',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 13,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Lek rozkurczowy na bóle brzucha i skurcze żołądkowe.',
    effectSummary: 'Uśmierza skurcze i ból brzucha',
    relievesSymptom: 'stomach_ache',
    symptomReliefPower: 80,
    stressDelta: -5,
    anxietyDelta: -1,
    energyDelta: 3,
    restDelta: 2,
    happinessDelta: 2,
  },
  {
    id: 'med_stoperan',
    name: 'Stoperan 2 mg (Kapsułki)',
    category: 'stomach',
    categoryLabel: 'Problemy żołądkowe',
    price: 18,
    icon: '🫧',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 12,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Szybkie wsparcie przy zatruciu pokarmowym i nagłych problemach trawiennych.',
    effectSummary: 'Stabilizuje żołądek po zatruciu',
    relievesSymptom: 'stomach_ache',
    symptomReliefPower: 84,
    stressDelta: -5,
    anxietyDelta: -2,
    energyDelta: 4,
    restDelta: 2,
    happinessDelta: 3,
  },
  {
    id: 'med_rennie',
    name: 'Rennie Antacidum (Miętowe)',
    category: 'stomach',
    categoryLabel: 'Problemy żołądkowe',
    price: 17,
    icon: '🌿',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 16,
    dailyDoseLimit: 4,
    cooldownMinutes: 120,
    description: 'Tabletki do ssania neutralizujące zgagę, refluks i nadkwasotę po szybkim jedzeniu.',
    effectSummary: 'Likwiduje zgagę i pieczenie',
    relievesSymptom: 'stomach_ache',
    symptomReliefPower: 70,
    stressDelta: -4,
    anxietyDelta: 0,
    energyDelta: 2,
    restDelta: 1,
    happinessDelta: 2,
  },
  {
    id: 'med_iberogast',
    name: 'Iberogast Krople Ziołowe 20 ml',
    category: 'stomach',
    categoryLabel: 'Problemy żołądkowe',
    price: 36,
    icon: '🧪',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 8,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Wyciąg z 9 ziół na przewlekłą niestrawność, stresowy ścisk żołądka i wzdęcia.',
    effectSummary: 'Koi żołądek nerwowy, stres -6',
    relievesSymptom: 'stomach_ache',
    symptomReliefPower: 86,
    stressDelta: -6,
    anxietyDelta: -3,
    energyDelta: 3,
    restDelta: 3,
    happinessDelta: 3,
  },
  {
    id: 'med_controloc_rx',
    name: 'Controloc 40 mg Gastro-Ochrona (Recepta)',
    category: 'stomach',
    categoryLabel: 'Problemy żołądkowe',
    price: 42,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['gp'],
    baseStock: 6,
    dailyDoseLimit: 1,
    cooldownMinutes: 480,
    description: 'Inhibitor pompy protonowej na receptę przy ostrym zapaleniu błony śluzowej żołądka.',
    effectSummary: 'Pełna ochrona żołądka na cały dzień',
    relievesSymptom: 'stomach_ache',
    symptomReliefPower: 100,
    stressDelta: -8,
    anxietyDelta: -2,
    energyDelta: 5,
    restDelta: 4,
    happinessDelta: 4,
  },

  // 5. KROPLE DO OCZU (5)
  {
    id: 'med_hyabak_drops',
    name: 'Hyabak Nawilżające Krople do Oczu',
    category: 'eye_drops',
    categoryLabel: 'Krople do oczu',
    price: 39,
    icon: '👁️',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 10,
    dailyDoseLimit: 4,
    cooldownMinutes: 120,
    description: 'Sztuczne łzy bez konserwantów dla zmęczonych oczu po długiej jeździe lub ekranach.',
    effectSummary: 'Nawilża suche i zmęczone oczy',
    relievesSymptom: 'eye_strain',
    symptomReliefPower: 78,
    stressDelta: -3,
    anxietyDelta: 0,
    energyDelta: 4,
    restDelta: 3,
    happinessDelta: 2,
  },
  {
    id: 'med_starazolin_redfree',
    name: 'Starazolin RedFree Krople',
    category: 'eye_drops',
    categoryLabel: 'Krople do oczu',
    price: 21,
    icon: '👁️',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 12,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Błyskawicznie usuwa zaczerwienienie i przekrwienie spojówek po nieprzespanej nocy.',
    effectSummary: 'Usuwa zaczerwienienie oczu',
    relievesSymptom: 'eye_strain',
    symptomReliefPower: 85,
    stressDelta: -4,
    anxietyDelta: -1,
    energyDelta: 3,
    restDelta: 2,
    happinessDelta: 3,
  },
  {
    id: 'med_visine_classic',
    name: 'Visine Classic Krople',
    category: 'eye_drops',
    categoryLabel: 'Krople do oczu',
    price: 24,
    icon: '💧',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 11,
    dailyDoseLimit: 3,
    cooldownMinutes: 180,
    description: 'Krople zmniejszające podrażnienie oczu od dymu, wiatru i kurzu.',
    effectSummary: 'Koi pieczenie oczu',
    relievesSymptom: 'eye_strain',
    symptomReliefPower: 80,
    stressDelta: -3,
    anxietyDelta: 0,
    energyDelta: 3,
    restDelta: 2,
    happinessDelta: 2,
  },
  {
    id: 'med_allergodil_eye',
    name: 'Allergodil Krople Przeciwalergiczne',
    category: 'eye_drops',
    categoryLabel: 'Krople do oczu',
    price: 35,
    icon: '💧',
    requiresPrescription: false,
    prescriberTypes: ['gp'],
    baseStock: 8,
    dailyDoseLimit: 2,
    cooldownMinutes: 240,
    description: 'Krople na łzawienie i alergiczne zapalenie spojówek.',
    effectSummary: 'Znosi łzawienie i swędzenie oczu',
    relievesSymptom: 'eye_strain',
    symptomReliefPower: 88,
    stressDelta: -4,
    anxietyDelta: -1,
    energyDelta: 3,
    restDelta: 2,
    happinessDelta: 3,
  },
  {
    id: 'med_maxitrol_rx',
    name: 'Maxitrol Krople Steroidowe (Recepta)',
    category: 'eye_drops',
    categoryLabel: 'Krople do oczu',
    price: 46,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['gp'],
    baseStock: 5,
    dailyDoseLimit: 2,
    cooldownMinutes: 360,
    description: 'Specjalistyczne krople przeciwzapalne z antybiotykiem wydawane wyłącznie na receptę.',
    effectSummary: 'Leczy silne zapalenie spojówek',
    relievesSymptom: 'eye_strain',
    symptomReliefPower: 100,
    stressDelta: -6,
    anxietyDelta: -2,
    energyDelta: 4,
    restDelta: 4,
    happinessDelta: 4,
  },

  // 6. PROBLEMY ZE SNEM (5)
  {
    id: 'med_melatonina_5mg',
    name: 'Melatonina LEK-AM 5 mg',
    category: 'sleep',
    categoryLabel: 'Problemy ze snem',
    price: 24,
    icon: '🌙',
    requiresPrescription: false,
    prescriberTypes: ['gp', 'psychologist', 'psychiatrist'],
    baseStock: 14,
    dailyDoseLimit: 2,
    cooldownMinutes: 360,
    description: 'Naturalny hormon regulujący rytm dobowy i ułatwiający zasypianie po zmianach nocnych.',
    effectSummary: 'Wypoczęcie +16, redukuje bezsenność',
    relievesSymptom: 'insomnia',
    symptomReliefPower: 65,
    stressDelta: -7,
    anxietyDelta: -4,
    energyDelta: 5,
    restDelta: 16,
    happinessDelta: 3,
  },
  {
    id: 'med_valerin_max',
    name: 'Valerin Max (Ekstrakt z kozłka)',
    category: 'sleep',
    categoryLabel: 'Problemy ze snem',
    price: 22,
    icon: '🌿',
    requiresPrescription: false,
    prescriberTypes: ['gp', 'psychologist'],
    baseStock: 12,
    dailyDoseLimit: 2,
    cooldownMinutes: 240,
    description: 'Silna dawka waleriany wyciszająca napięcie nerwowe przed snem.',
    effectSummary: 'Wycisza wieczorne napięcie, sen +14',
    relievesSymptom: 'insomnia',
    symptomReliefPower: 60,
    stressDelta: -9,
    anxietyDelta: -6,
    energyDelta: 2,
    restDelta: 14,
    happinessDelta: 3,
  },
  {
    id: 'med_positivum_sen',
    name: 'Positivum Sen Melisa + Magnez',
    category: 'sleep',
    categoryLabel: 'Problemy ze snem',
    price: 28,
    icon: '🍵',
    requiresPrescription: false,
    prescriberTypes: ['gp', 'psychologist'],
    baseStock: 11,
    dailyDoseLimit: 2,
    cooldownMinutes: 240,
    description: 'Zestaw ziół i magnezu ułatwiający spokojne zasypianie i głębszy wypoczynek.',
    effectSummary: 'Wypoczęcie +15, Stres -8',
    relievesSymptom: 'insomnia',
    symptomReliefPower: 68,
    stressDelta: -8,
    anxietyDelta: -5,
    energyDelta: 4,
    restDelta: 15,
    happinessDelta: 4,
  },
  {
    id: 'med_nasen_rx',
    name: 'Nasen 10 mg (Zolpidem · Recepta)',
    category: 'sleep',
    categoryLabel: 'Problemy ze snem',
    price: 42,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['gp', 'psychiatrist'],
    baseStock: 6,
    dailyDoseLimit: 1,
    cooldownMinutes: 600,
    description: 'Lek nasenny na receptę do krótkotrwałego leczenia ciężkiej bezsenności.',
    effectSummary: 'Głęboki sen: Wypoczęcie +28, usuwa bezsenność',
    relievesSymptom: 'insomnia',
    symptomReliefPower: 95,
    stressDelta: -14,
    anxietyDelta: -8,
    energyDelta: 6,
    restDelta: 28,
    happinessDelta: 5,
  },
  {
    id: 'med_zolpic_forte_rx',
    name: 'Zolpic Forte 10 mg (Recepta)',
    category: 'sleep',
    categoryLabel: 'Problemy ze snem',
    price: 48,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['psychiatrist'],
    baseStock: 5,
    dailyDoseLimit: 1,
    cooldownMinutes: 720,
    description: 'Wystawiany przez psychiatrę lek nasenny przy przewlekłych zaburzeniach snu.',
    effectSummary: 'Wypoczęcie +32, pełne wyciszenie nocy',
    relievesSymptom: 'insomnia',
    symptomReliefPower: 100,
    stressDelta: -16,
    anxietyDelta: -10,
    energyDelta: 8,
    restDelta: 32,
    happinessDelta: 6,
  },

  // 7. LEKI PSYCHIATRYCZNE (5)
  {
    id: 'med_deprim_forte',
    name: 'Deprim Forte 425 mg (Bez recepty)',
    category: 'psychiatric',
    categoryLabel: 'Leki psychiatryczne',
    price: 33,
    icon: '🧠',
    requiresPrescription: false,
    prescriberTypes: ['gp', 'psychologist', 'psychiatrist'],
    baseStock: 10,
    dailyDoseLimit: 2,
    cooldownMinutes: 300,
    description: 'Ziołowy lek dostępny bez recepty na przejściowe obniżenie nastroju i napięcie.',
    effectSummary: 'Lęk -8, Stres -9, Nastrój +5',
    relievesSymptom: 'anxiety_episode',
    symptomReliefPower: 52,
    stressDelta: -9,
    anxietyDelta: -8,
    energyDelta: 2,
    restDelta: 4,
    happinessDelta: 5,
  },
  {
    id: 'med_asentra_rx',
    name: 'Asentra 50 mg Sertralina (Recepta)',
    category: 'psychiatric',
    categoryLabel: 'Leki psychiatryczne',
    price: 54,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['psychiatrist', 'gp'],
    baseStock: 6,
    dailyDoseLimit: 1,
    cooldownMinutes: 600,
    description: 'Nowoczesny lek z grupy SSRI przepisany przez psychiatrę na zaburzenia lękowe i nastrój.',
    effectSummary: 'Lęk -20, Stres -16, Nastrój +9',
    relievesSymptom: 'anxiety_episode',
    symptomReliefPower: 92,
    stressDelta: -16,
    anxietyDelta: -20,
    energyDelta: 4,
    restDelta: 8,
    happinessDelta: 9,
  },
  {
    id: 'med_seronil_rx',
    name: 'Seronil 20 mg Fluoksetyna (Recepta)',
    category: 'psychiatric',
    categoryLabel: 'Leki psychiatryczne',
    price: 49,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['psychiatrist'],
    baseStock: 6,
    dailyDoseLimit: 1,
    cooldownMinutes: 600,
    description: 'Lek przeciwdepresyjny stabilizujący motywację, energię psychiczną i odporność na stres.',
    effectSummary: 'Lęk -18, Energia +8, Nastrój +10',
    relievesSymptom: 'anxiety_episode',
    symptomReliefPower: 90,
    stressDelta: -14,
    anxietyDelta: -18,
    energyDelta: 8,
    restDelta: 6,
    happinessDelta: 10,
  },
  {
    id: 'med_escitil_rx',
    name: 'Escitil 10 mg Escitalopram (Recepta)',
    category: 'psychiatric',
    categoryLabel: 'Leki psychiatryczne',
    price: 58,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['psychiatrist'],
    baseStock: 5,
    dailyDoseLimit: 1,
    cooldownMinutes: 600,
    description: 'Selektywny lek psychiatryczny na napady paniki, fobię społeczną i przewlekły stres.',
    effectSummary: 'Lęk -24, Stres -18, Nastrój +9',
    relievesSymptom: 'anxiety_episode',
    symptomReliefPower: 96,
    stressDelta: -18,
    anxietyDelta: -24,
    energyDelta: 5,
    restDelta: 7,
    happinessDelta: 9,
  },
  {
    id: 'med_xanax_sr_rx',
    name: 'Xanax SR 0.5 mg Alprazolam (Recepta)',
    category: 'psychiatric',
    categoryLabel: 'Leki psychiatryczne',
    price: 68,
    icon: '📋',
    requiresPrescription: true,
    prescriberTypes: ['psychiatrist'],
    baseStock: 4,
    dailyDoseLimit: 1,
    cooldownMinutes: 720,
    description: 'Doraźny lek przeciwlękowy o przedłużonym uwalnianiu. Ścisły limit 1 dawka na dobę.',
    effectSummary: 'Natychmiastowe wyciszenie paniki: Lęk -30, Stres -24',
    relievesSymptom: 'anxiety_episode',
    symptomReliefPower: 100,
    stressDelta: -24,
    anxietyDelta: -30,
    energyDelta: -2,
    restDelta: 12,
    happinessDelta: 7,
  },
];

export function getMedicationById(id: string): MedicationSpec | undefined {
  return MEDICATIONS_CATALOG.find((m) => m.id === id);
}

// ============================================================================
// 2. CLINIC DOCTORS & 36+ CLINICAL QUESTIONS BANK
// ============================================================================

export interface DoctorProfile {
  specialistType: SpecialistType;
  specialistLabel: string;
  doctorName: string;
  roomLabel: string;
  visitPrice: number;
  bio: string;
  canIssueRx: boolean;
}

export const CLINIC_DOCTORS: Record<SpecialistType, DoctorProfile> = {
  gp: {
    specialistType: 'gp',
    specialistLabel: 'Lekarz rodzinny',
    doctorName: 'dr n. med. Tomasz Kowalczyk',
    roomLabel: 'Gabinet 101 · Medycyna Rodzinna',
    visitPrice: 150,
    bio: 'Internista. Diagnozuje infekcje, bóle, alergie, problemy żołądkowe, narząd wzroku i wystawia podstawowe recepty.',
    canIssueRx: true,
  },
  psychologist: {
    specialistType: 'psychologist',
    specialistLabel: 'Psycholog',
    doctorName: 'mgr Anna Zielińska',
    roomLabel: 'Gabinet 102 · Psychoterapia',
    visitPrice: 220,
    bio: 'Psycholog kliniczny i terapeuta. Pomaga przy kryzysach rodzinnych, wypaleniu, stresie i lękach bez farmakoterapii.',
    canIssueRx: false,
  },
  psychiatrist: {
    specialistType: 'psychiatrist',
    specialistLabel: 'Psychiatra',
    doctorName: 'lek. med. Marek Kamiński',
    roomLabel: 'Gabinet 103 · Psychiatria',
    visitPrice: 300,
    bio: 'Specjalista psychiatra. Prowadzi pogłębiony wywiad, ocenia stan psychiczny i wystawia e-Recepty na leki nasenne i psychiatryczne.',
    canIssueRx: true,
  },
};

export const CLINIC_AVAILABLE_HOURS = ['08:30', '10:00', '11:30', '13:30', '15:00', '16:30', '18:00'] as const;

export interface QuestionAnswerOption {
  label: string;
  text: string;
  doctorReaction: string;
  clinicalTag: string;
  severityWeight: number; // 0..3
  suggestCategory?: MedicationCategoryId;
}

export interface ClinicQuestionSpec {
  id: string;
  specialists: SpecialistType[];
  question: string;
  topicTag: string;
  options: QuestionAnswerOption[];
}

export const CLINIC_QA_BANK: ClinicQuestionSpec[] = [
  {
    id: 'q_how_feel',
    specialists: ['gp', 'psychologist', 'psychiatrist'],
    question: 'Jak się ostatnio czujesz na co dzień?',
    topicTag: 'Samopoczucie ogólne',
    options: [
      {
        label: 'Stabilnie, ale jestem przemęczony',
        text: 'Ogólnie daję radę, chociaż czuję ciągłe zmęczenie i brakuje mi sił pod koniec dnia.',
        doctorReaction: 'Zapisuję w karcie spadek energii i przeciążenie dobowe. Warto przyjrzeć się regeneracji.',
        clinicalTag: 'zmeczenie',
        severityWeight: 1,
      },
      {
        label: 'Jestem spięty i przytłoczony',
        text: 'Czuję stałe napięcie, rozdrażnienie i ciężko mi złapać równowagę w ostatnich dniach.',
        doctorReaction: 'Widzę wyraźne objawy przewlekłego stresu. Omówmy co dokładnie go napędza.',
        clinicalTag: 'wysoki_stres',
        severityWeight: 2,
        suggestCategory: 'psychiatric',
      },
      {
        label: 'Mam fizyczne dolegliwości',
        text: 'Męczy mnie osłabienie fizyczne, ból głowy albo dolegliwości ze strony ciała.',
        doctorReaction: 'Rozumiem, musimy wykluczyć tło infekcyjne lub przeciążeniowe i dobrać leczenie.',
        clinicalTag: 'objawy_somatyczne',
        severityWeight: 2,
        suggestCategory: 'painkillers',
      },
      {
        label: 'Dobrze, przyszedłem kontrolnie',
        text: 'Czuję się dobrze, chcę tylko skontrolować swój stan zdrowia i profilaktykę.',
        doctorReaction: 'To bardzo odpowiedzialne podejście. Sprawdźmy pozostałe obszary.',
        clinicalTag: 'kontrola',
        severityWeight: 0,
      },
    ],
  },
  {
    id: 'q_sleep',
    specialists: ['gp', 'psychologist', 'psychiatrist'],
    question: 'Czy masz problemy ze snem?',
    topicTag: 'Sen i bezsenność',
    options: [
      {
        label: 'Nie mogę zasnąć i wybudzam się',
        text: 'Kręcę się w łóżku godzinami, a w nocy często budzę się z natłokiem myśli.',
        doctorReaction: 'Zaburzenia ciągłości snu mocno osłabiają organizm. Zanotowałem to w dokumentacji.',
        clinicalTag: 'bezsennosc',
        severityWeight: 3,
        suggestCategory: 'sleep',
      },
      {
        label: 'Śpię za krótko przez pracę / stres',
        text: 'Zasypiam późno i śpię po 4–5 godzin, przez co rano jestem kompletnie rozbity.',
        doctorReaction: 'Deficyt snu napędza stres i bóle głowy. Musimy zadbać o higienę snu lub wsparcie.',
        clinicalTag: 'niedobor_snu',
        severityWeight: 2,
        suggestCategory: 'sleep',
      },
      {
        label: 'Zdarza się sporadycznie',
        text: 'Większość nocy przesypiam normalnie, ale po trudniejszych dniach mam problem z zaśnięciem.',
        doctorReaction: 'Przy sporadycznej bezsenności często pomaga rutyna wieczorna i łagodne środki bez recepty.',
        clinicalTag: 'lekki_problem_snu',
        severityWeight: 1,
      },
      {
        label: 'Śpię dobrze (7–8 godzin)',
        text: 'Zasypiam bez większych trudności i budzę się wypoczęty.',
        doctorReaction: 'Świetnie, prawidłowy sen to fundament odporności i stabilności psychicznej.',
        clinicalTag: 'sen_ok',
        severityWeight: 0,
      },
    ],
  },
  {
    id: 'q_anxiety',
    specialists: ['psychologist', 'psychiatrist', 'gp'],
    question: 'Czy odczuwasz niepokój lub stany lękowe?',
    topicTag: 'Lęk i niepokój',
    options: [
      {
        label: 'Tak, częsty ścisk w klatce i lęk',
        text: 'Tak, zdarzają mi się nagłe fale niepokoju, kołatanie serca i poczucie ciągłego zagrożenia.',
        doctorReaction: 'Takie objawy wymagają uważnej opieki. Odnotowuję epizody lękowe do dalszej oceny terapeutycznej.',
        clinicalTag: 'silny_lek',
        severityWeight: 3,
        suggestCategory: 'psychiatric',
      },
      {
        label: 'Martwię się o pieniądze i przyszłość',
        text: 'Odczuwam głównie napięcie związane z sytuacją finansową, pracą lub problemami w mieście.',
        doctorReaction: 'Przewlekłe zamartwianie się wyczerpuje zasoby poznawcze. Warto rozważyć konkretny plan wsparcia.',
        clinicalTag: 'napiecie_lekowe',
        severityWeight: 2,
        suggestCategory: 'psychiatric',
      },
      {
        label: 'Nie, czuję się spokojny',
        text: 'Nie odczuwam stanów lękowych, reaguję na sytuacje adekwatnie.',
        doctorReaction: 'Dobrze to słyszeć. Zapisuję brak objawów lękowych w wywiadzie.',
        clinicalTag: 'brak_leku',
        severityWeight: 0,
      },
    ],
  },
  {
    id: 'q_concentration',
    specialists: ['psychologist', 'psychiatrist', 'gp'],
    question: 'Czy masz trudności z koncentracją?',
    topicTag: 'Koncentracja i pamięć',
    options: [
      {
        label: 'Tak, rozpraszam się i zapominam',
        text: 'Ciężko mi się skupić w pracy i podczas jazdy, ciągle gubię wątek.',
        doctorReaction: 'Zaburzenia koncentracji często towarzyszą niewyspaniu i przeciążeniu układu nerwowego.',
        clinicalTag: 'problemy_koncentracji',
        severityWeight: 2,
        suggestCategory: 'sleep',
      },
      {
        label: 'Tylko gdy jestem zmęczony',
        text: 'Kiedy się wyśpię, skupiam się dobrze. Problemy pojawiają się po długich zmianach.',
        doctorReaction: 'To naturalna reakcja zmęczeniowa. Przerwy i nawodnienie szybko pomogą.',
        clinicalTag: 'zmeczenie_poznawcze',
        severityWeight: 1,
      },
      {
        label: 'Koncentracja jest w normie',
        text: 'Nie mam problemów ze skupieniem uwagi ani podejmowaniem decyzji.',
        doctorReaction: 'Zapisuję prawidłową sprawność poznawczą.',
        clinicalTag: 'koncentracja_ok',
        severityWeight: 0,
      },
    ],
  },
  {
    id: 'q_worries',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Czy coś Cię ostatnio szczególnie martwi?',
    topicTag: 'Bieżące zmartwienia',
    options: [
      {
        label: 'Długi, brak stabilności lub utrata pracy',
        text: 'Najbardziej ciąży mi brak stabilności finansowej i niepewność co będzie dalej.',
        doctorReaction: 'Sytuacja bytowa bardzo mocno wpływa na zdrowie psychiczne. W razie kryzysu warto też skorzystać ze wsparcia MOPS.',
        clinicalTag: 'stres_bytowy',
        severityWeight: 2,
      },
      {
        label: 'Problemy prawne albo konflikt z policją',
        text: 'Stresują mnie postępowania, mandaty lub napięta sytuacja wokół mojej przeszłości.',
        doctorReaction: 'Rozumiem. Dziękuję za szczerość — pracujemy tu w pełnej tajemnicy lekarskiej.',
        clinicalTag: 'stres_prawny',
        severityWeight: 2,
        suggestCategory: 'psychiatric',
      },
      {
        label: 'Samotność i brak wsparcia',
        text: 'Czuję się wyobcowany i mam wrażenie, że ze wszystkim zostałem zupełnie sam.',
        doctorReaction: 'Izolacja społeczna pogłębia obniżenie nastroju. Dobrze, że przyszedłeś porozmawiać.',
        clinicalTag: 'izolacja',
        severityWeight: 2,
      },
      {
        label: 'Drobne sprawy dnia codziennego',
        text: 'Nic poważnego — zwykłe codzienne obowiązki.',
        doctorReaction: 'To dobra wiadomość. Przejdźmy do kolejnej części wywiadu.',
        clinicalTag: 'brak_zmartwien',
        severityWeight: 0,
      },
    ],
  },
  {
    id: 'q_family',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Czy masz problemy rodzinne lub konflikty z bliskimi?',
    topicTag: 'Relacje rodzinne',
    options: [
      {
        label: 'Tak, poważny konflikt z rodzicami',
        text: 'Relacje z rodzicami są bardzo napięte, doszło do kłótni albo zerwania kontaktu.',
        doctorReaction: 'Konflikty w domu rodzinnym pozostawiają głęboki ślad emocjonalny. Będziemy nad tym pracować.',
        clinicalTag: 'konflikt_rodzinny',
        severityWeight: 2,
      },
      {
        label: 'Chłodny dystans, mało rozmawiamy',
        text: 'Nie kłócimy się otwarcie, ale brakuje nam zrozumienia i bliskiej więzi.',
        doctorReaction: 'Czasem spokojna, szczera rozmowa bez presji pomaga odbudować zaufanie krok po kroku.',
        clinicalTag: 'dystans_rodzinny',
        severityWeight: 1,
      },
      {
        label: 'Mamy dobre relacje',
        text: 'Z rodziną dogaduję się dobrze i mogę liczyć na ich wsparcie.',
        doctorReaction: 'Stabilne zaplecze rodzinne to ogromny czynnik ochronny.',
        clinicalTag: 'rodzina_ok',
        severityWeight: 0,
      },
    ],
  },
  {
    id: 'q_substances',
    specialists: ['gp', 'psychologist', 'psychiatrist'],
    question: 'Czy używasz alkoholu lub substancji psychoaktywnych?',
    topicTag: 'Substancje i używki',
    options: [
      {
        label: 'Zdarza się częściej pod wpływem stresu',
        text: 'Sięgam po alkohol albo inne środki częściej niż powinienem, żeby rozładować napięcie.',
        doctorReaction: 'Doceniam szczerość. Używki chwilowo maskują lęk, ale na dłuższą metę go pogłębiają — dobierzemy bezpieczniejsze metody.',
        clinicalTag: 'ryzyko_uzywek',
        severityWeight: 3,
        suggestCategory: 'psychiatric',
      },
      {
        label: 'Okazjonalnie lub tylko papierosy/kawa',
        text: 'Piję tylko okazjonalnie w weekend albo ograniczam się do kawy i nikotyny.',
        doctorReaction: 'W porządku. Przy lekach nasennych i przeciwlękowych zalecam jednak pełną abstynencję od alkoholu.',
        clinicalTag: 'uzywki_okazjonalne',
        severityWeight: 1,
      },
      {
        label: 'Całkowicie unikam używek',
        text: 'Nie piję alkoholu i nie stosuję żadnych substancji psychoaktywnych.',
        doctorReaction: 'Znakomicie, brak interakcji bardzo ułatwia bezpieczne dobranie terapii.',
        clinicalTag: 'abstynencja',
        severityWeight: 0,
      },
    ],
  },
  {
    id: 'q_housing_safety',
    specialists: ['psychologist', 'psychiatrist', 'gp'],
    question: 'Czy czujesz się bezpiecznie w swoim miejscu zamieszkania?',
    topicTag: 'Warunki mieszkaniowe i bezpieczeństwo',
    options: [
      {
        label: 'Jestem bezdomny / śpię w schronisku lub aucie',
        text: 'Nie mam obecnie własnego mieszkania — korzystam ze schroniska, noclegów w aucie albo doraźnych miejsc.',
        doctorReaction: 'Brak bezpiecznego dachu nad głową to ogromne obciążenie dla zdrowia. Zgłoś sprawę w MOPS i chroń organizm przed wychłodzeniem.',
        clinicalTag: 'bezdomnosc_kryzys',
        severityWeight: 3,
        suggestCategory: 'cold_fever',
      },
      {
        label: 'Warunki są słabe lub niestabilne',
        text: 'Mieszkanie jest ciasne albo boję się o utrzymanie czynszu w kolejnym miesiącu.',
        doctorReaction: 'Niepewność mieszkaniowa wywołuje stały wyrzut kortyzolu. Odnotowuję to w karcie.',
        clinicalTag: 'niepewnosc_lokum',
        severityWeight: 2,
      },
      {
        label: 'Tak, mam spokojne i bezpieczne miejsce',
        text: 'Czuję się u siebie bezpiecznie i mam dobre warunki do wypoczynku.',
        doctorReaction: 'Bardzo dobrze, stabilne otoczenie sprzyja szybkiemu powrotowi do formy.',
        clinicalTag: 'mieszkanie_ok',
        severityWeight: 0,
      },
    ],
  },
  {
    id: 'q_prev_psych',
    specialists: ['psychiatrist', 'psychologist'],
    question: 'Czy korzystałeś wcześniej z pomocy psychiatry lub psychologa?',
    topicTag: 'Dotychczasowe leczenie',
    options: [
      {
        label: 'To moja pierwsza taka wizyta',
        text: 'Nie, wcześniej nigdy nie chodziłem do psychiatry ani na terapię.',
        doctorReaction: 'Pierwszy krok bywa najtrudniejszy. Dobrze, że zdecydowałeś się na konsultację tutaj.',
        clinicalTag: 'pierwsza_wizyta',
        severityWeight: 1,
      },
      {
        label: 'Tak, leczyłem się kiedyś farmakologicznie',
        text: 'Tak, w przeszłości brałem leki na sen albo na wyciszenie lęku i pomogły mi przetrwać trudniejszy okres.',
        doctorReaction: 'To cenna informacja kliniczna. Wiem, jaką grupę leków dobrze tolerujesz.',
        clinicalTag: 'wczesniejsze_leki',
        severityWeight: 2,
        suggestCategory: 'psychiatric',
      },
      {
        label: 'Tak, korzystałem z psychoterapii',
        text: 'Byłem wcześniej na kilku sesjach u psychologa i dobrze reagowałem na rozmowę.',
        doctorReaction: 'Świetnie, możemy kontynuować pracę w oparciu o sprawdzone techniki.',
        clinicalTag: 'wczesniejsza_terapia',
        severityWeight: 1,
      },
    ],
  },
  // 27 additional clinical questions to exceed 36 curated doctor questions!
  {
    id: 'q_headaches',
    specialists: ['gp'],
    question: 'Czy dokuczają Ci częste bóle głowy, karku lub zawroty?',
    topicTag: 'Bóle głowy',
    options: [
      { label: 'Tak, silne i pulsujące bóle głowy', text: 'Boli mnie głowa niemal codziennie, zwłaszcza w skroniach i po pracy.', doctorReaction: 'Może to być migrena napięciowa. Dobierzemy lek przeciwbólowy i sprawdzimy odpoczynek.', clinicalTag: 'bol_glowy', severityWeight: 3, suggestCategory: 'painkillers' },
      { label: 'Lekki ból po długiej jeździe / ekranie', text: 'Głowa pobolewa mnie głównie wieczorami po całym dniu.', doctorReaction: 'Pomogą przerwy, nawodnienie oraz doraźny lek przeciwbólowy z apteki.', clinicalTag: 'lekki_bol_glowy', severityWeight: 1, suggestCategory: 'painkillers' },
      { label: 'Nie, nie mam bólów głowy', text: 'Nie odczuwam żadnych bólów ani zawrotów głowy.', doctorReaction: 'Zapisuję brak dolegliwości bólowych.', clinicalTag: 'brak_bolu', severityWeight: 0 },
    ],
  },
  {
    id: 'q_cold_symptoms',
    specialists: ['gp'],
    question: 'Czy masz stan podgorączkowy, kaszel, katar lub ból gardła?',
    topicTag: 'Objawy infekcji',
    options: [
      { label: 'Tak, gorączka, dreszcze i kaszel', text: 'Mam dreszcze, podwyższoną temperaturę i czuję się rozbity jak przy grypie.', doctorReaction: 'Wygląda to na aktywną infekcję dróg oddechowych. Zalecam odpoczynek i kurację przeciwgorączkową.', clinicalTag: 'infekcja_ostra', severityWeight: 3, suggestCategory: 'cold_fever' },
      { label: 'Lekkie drapanie w gardle i katar', text: 'Trochę cieknie mi z nosa i drapie w gardle od wczoraj.', doctorReaction: 'Warto włączyć gorące saszetki przeciwprzeziębieniowe zanim infekcja się rozwinie.', clinicalTag: 'infekcja_lekka', severityWeight: 1, suggestCategory: 'cold_fever' },
      { label: 'Brak objawów przeziębienia', text: 'Nie gorączkuję i drogi oddechowe są czyste.', doctorReaction: 'Świetnie, wykluczamy aktywną infekcję.', clinicalTag: 'brak_infekcji', severityWeight: 0 },
    ],
  },
  {
    id: 'q_allergy_check',
    specialists: ['gp'],
    question: 'Czy zauważasz objawy alergii: kichanie, wysypkę albo łzawienie?',
    topicTag: 'Reakcje alergiczne',
    options: [
      { label: 'Tak, uporczywy katar sienny i świąd', text: 'Ciągle kicham na zewnątrz, swędzi mnie nos i mam zaczerwienioną skórę.', doctorReaction: 'Klasyczna reakcja alergiczna. Przyda się sprawdzony lek przeciwhistaminowy.', clinicalTag: 'alergia_aktywna', severityWeight: 2, suggestCategory: 'allergy' },
      { label: 'Tylko lekkie podrażnienie w sezonie', text: 'Czasem pokicham w parku albo przy kurzu, ale bez dużych problemów.', doctorReaction: 'Leki bez recepty z cetyryzyną lub loratadyną szybko to opanują.', clinicalTag: 'alergia_lekka', severityWeight: 1, suggestCategory: 'allergy' },
      { label: 'Nie mam alergii', text: 'Nie zauważyłem żadnych reakcji uczuleniowych.', doctorReaction: 'Zapisuję brak wywiadu alergicznego.', clinicalTag: 'brak_alergii', severityWeight: 0 },
    ],
  },
  {
    id: 'q_stomach_check',
    specialists: ['gp'],
    question: 'Jak reaguje Twój żołądek? Czy pojawia się zgaga, nudności albo skurcze?',
    topicTag: 'Układ pokarmowy',
    options: [
      { label: 'Częsty ból żołądka, zgaga i skurcze', text: 'Po posiłkach piecze mnie w przełyku, mam skurcze i czuję ciężkość na żołądku.', doctorReaction: 'Stres i jedzenie w biegu mocno drażnią śluzówkę żołądka. Warto włączyć leki osłonowe.', clinicalTag: 'zoladek_ostry', severityWeight: 3, suggestCategory: 'stomach' },
      { label: 'Czasami niestrawność po fast-foodzie', text: 'Zdarza się po ciężkim posiłku w mieście, ale szybko przechodzi.', doctorReaction: 'Krople ziołowe albo preparat zobojętniający załatwią sprawę doraźnie.', clinicalTag: 'zoladek_lekki', severityWeight: 1, suggestCategory: 'stomach' },
      { label: 'Trawienie działa prawidłowo', text: 'Nie mam żadnych bóli brzucha ani zgagi.', doctorReaction: 'Bardzo dobrze, układ pokarmowy bez zarzutu.', clinicalTag: 'zoladek_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_eyes_check',
    specialists: ['gp'],
    question: 'Czy odczuwasz pieczenie, suchość lub zaczerwienienie oczu?',
    topicTag: 'Zdrowie oczu',
    options: [
      { label: 'Tak, oczy pieką i są zaczerwienione', text: 'Po nocnej jeździe autem i patrzeniu w telefon oczy mocno mnie pieką i są przekrwione.', doctorReaction: 'To klasyczny zespół suchego oka i przemęczenie spojówek. Nawilżające krople przyniosą ulgę.', clinicalTag: 'zmeczenie_oczu', severityWeight: 2, suggestCategory: 'eye_drops' },
      { label: 'Lekkie zmęczenie pod koniec dnia', text: 'Wieczorem obraz lekko się męczy, ale bez bólu.', doctorReaction: 'Sztuczne łzy bez konserwantów będą idealne profilaktycznie.', clinicalTag: 'oczy_lekko', severityWeight: 1, suggestCategory: 'eye_drops' },
      { label: 'Wzrok i oczy bez dolegliwości', text: 'Oczy nie pieką i widzę wyraźnie.', doctorReaction: 'Zapisuję prawidłowy stan narządu wzroku.', clinicalTag: 'oczy_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_appetite',
    specialists: ['gp', 'psychiatrist', 'psychologist'],
    question: 'Jak wygląda Twój apetyt i regularność posiłków?',
    topicTag: 'Apetyt i odżywianie',
    options: [
      { label: 'Straciłem apetyt przez stres', text: 'Ze stresu ściska mnie w żołądku i czasem cały dzień nic porządnego nie jem.', doctorReaction: 'Spadek apetytu to częsty objaw napięcia nerwowego i obniżonego nastroju.', clinicalTag: 'brak_apetytu', severityWeight: 2 },
      { label: 'Jem głównie w biegu / fast food', text: 'Zazwyczaj łapię hot-doga albo pizzę w nocy, bez stałych pór.', doctorReaction: 'Nieregularne jedzenie odbija się na energii i żołądku.', clinicalTag: 'slaba_dieta', severityWeight: 1, suggestCategory: 'stomach' },
      { label: 'Jem regularnie i dobrze', text: 'Staram się jeść normalne obiady i dbam o energię.', doctorReaction: 'To bardzo wspiera regenerację.', clinicalTag: 'apetyt_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_blood_pressure',
    specialists: ['gp'],
    question: 'Czy miewasz kołatanie serca lub skoki ciśnienia po energetykach albo stresie?',
    topicTag: 'Układ krążenia',
    options: [
      { label: 'Tak, po kofeinie lub stresie serce wali', text: 'Czasem po kilku puszkach energetyka albo ciężkiej sytuacji serce bije mi bardzo szybko.', doctorReaction: 'Trzeba ograniczyć kofeinę i obniżyć poziom stresu, zanim dojdzie do nadciśnienia.', clinicalTag: 'kolatanie_serca', severityWeight: 2 },
      { label: 'Sporadycznie przy dużym wysiłku', text: 'Tylko na siłowni albo w bardzo stresującej sytuacji.', doctorReaction: 'To fizjologiczna reakcja na adrenalinę.', clinicalTag: 'wysilek_ok', severityWeight: 1 },
      { label: 'Tętno i ciśnienie spokojne', text: 'Nie odczuwam żadnego kołatania ani duszności.', doctorReaction: 'Bardzo dobrze.', clinicalTag: 'krazenie_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_work_burnout',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Jak radzisz sobie z obciążeniem w pracy lub obowiązkami w ciągu tygodnia?',
    topicTag: 'Wypalenie i praca',
    options: [
      { label: 'Czuję kompletne wypalenie', text: 'Każda kolejna zmiana to walka z samym sobą, nie mam już zapału do niczego.', doctorReaction: 'Wypalenie zawodowe wymaga wyraźnego rozdzielenia pracy od odpoczynku.', clinicalTag: 'wypalenie', severityWeight: 2, suggestCategory: 'psychiatric' },
      { label: 'Szukam pracy i stresuję się odrzuceniem', text: 'Brak stałego zajęcia odbiera mi poczucie sprawczości i pewność siebie.', doctorReaction: 'Szukanie pracy potrafi przytłoczyć — ważne, żeby nie zamykać się w domu.', clinicalTag: 'bezrobocie_stres', severityWeight: 2 },
      { label: 'Praca daje mi satysfakcję', text: 'Obowiązki układam na spokojnie i radzę sobie z zadaniami.', doctorReaction: 'Świetnie, poczucie sensu w pracy dobrze stabilizuje psychikę.', clinicalTag: 'praca_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_panic_triggers',
    specialists: ['psychiatrist', 'psychologist'],
    question: 'W jakich konkretnych momentach napięcie narasta u Ciebie najsilniej?',
    topicTag: 'Wyzwalacze stresu',
    options: [
      { label: 'Wieczorami, kiedy zostaję sam', text: 'W dzień jakoś funkcjonuję, ale w nocy przed snem wszystko do mnie wraca.', doctorReaction: 'Wieczorna gonitwa myśli to typowy schemat przy zaburzeniach lękowo-depresyjnych.', clinicalTag: 'lek_nocny', severityWeight: 2, suggestCategory: 'sleep' },
      { label: 'W kontaktach z ludźmi lub urzędach', text: 'Gdy muszę załatwić sprawę w urzędzie, banku czy pracy, pojawia się silna spinka.', doctorReaction: 'Możemy przećwiczyć techniki oddechowe i stopniowe oswajanie stresu społecznego.', clinicalTag: 'lek_spoleczny', severityWeight: 2, suggestCategory: 'psychiatric' },
      { label: 'Nie widzę wyraźnego schematu', text: 'Stres pojawia się raczej losowo przy niespodziewanych wydatkach.', doctorReaction: 'Zapisuję tę obserwację w notatce z wizyty.', clinicalTag: 'stres_sytuacyjny', severityWeight: 1 },
    ],
  },
  {
    id: 'q_mood_morning',
    specialists: ['psychiatrist', 'psychologist'],
    question: 'Jak wygląda Twój nastrój rano zaraz po przebudzeniu?',
    topicTag: 'Dobowy rytm nastroju',
    options: [
      { label: 'Bardzo ciężko wstać, brak sensu', text: 'Rano czuję przygnębienie i ciężar, jakbym nie miał po co zaczynać dnia.', doctorReaction: 'Poranne obniżenie nastroju i spadek napędu to ważny sygnał diagnostyczny dla psychiatry.', clinicalTag: 'spadek_nastroju_rano', severityWeight: 3, suggestCategory: 'psychiatric' },
      { label: 'Zaspany, ale się rozkręcam', text: 'Pierwsze 20 minut jest ciężkie, potem po kawie wracam do normy.', doctorReaction: 'To normalna bezwładność snu.', clinicalTag: 'rozruch_ok', severityWeight: 0 },
      { label: 'Budzę się z energią', text: 'Wstaję bez problemu i mam plan na dzień.', doctorReaction: 'To bardzo dobry objaw.', clinicalTag: 'rano_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_pleasure_hobbies',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Czy czynności, które kiedyś sprawiały Ci radość, nadal Cię cieszą?',
    topicTag: 'Anhedonia i motywacja',
    options: [
      { label: 'Nic mnie już nie cieszy', text: 'Rzeczy, które kiedyś lubiłem — spotkania, auta, wyjścia — teraz są mi obojętne.', doctorReaction: 'Utrata zdolności do odczuwania przyjemności (anhedonia) wymaga uważnego leczenia.', clinicalTag: 'anhedonia', severityWeight: 3, suggestCategory: 'psychiatric' },
      { label: 'Cieszą mniej niż kiedyś', text: 'Czasem coś poprawi mi humor, ale na bardzo krótko.', doctorReaction: 'Warto stopniowo odbudowywać małe rutyny przyjemnościowe.', clinicalTag: 'spadek_satysfakcji', severityWeight: 2 },
      { label: 'Tak, mam swoje pasje i radość', text: 'Nadal czerpię frajdę ze spotkań ze znajomymi i rozwoju.', doctorReaction: 'Znakomicie, utrzymuj ten kontakt z ludźmi.', clinicalTag: 'pasje_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_nightmares',
    specialists: ['psychiatrist', 'psychologist'],
    question: 'Czy budzą Cię koszmary albo nagłe poczucie paniki w nocy?',
    topicTag: 'Jakość snu REM',
    options: [
      { label: 'Tak, często budzę się zlany potem', text: 'Śnią mi się ciężkie sny i budzę się z przyspieszonym tętnem.', doctorReaction: 'Koszmary podnoszą poziom lęku również za dnia. Zanotowałem to.', clinicalTag: 'koszmary', severityWeight: 2, suggestCategory: 'sleep' },
      { label: 'Rzadko, tylko po ciężkim dniu', text: 'Zdarza się bardzo rzadko.', doctorReaction: 'Warto zadbać o wyciszenie na godzinę przed snem.', clinicalTag: 'koszmary_rzadkie', severityWeight: 1 },
      { label: 'Nie mam takich objawów', text: 'Nie pamiętam koszmarów ani nocnych wybudzeń lękowych.', doctorReaction: 'Dobrze, to ułatwia regenerację.', clinicalTag: 'brak_koszmarow', severityWeight: 0 },
    ],
  },
  {
    id: 'q_irritability',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Czy zauważasz u siebie wybuchy złości lub zniecierpliwienie?',
    topicTag: 'Regulacja emocji',
    options: [
      { label: 'Tak, drobiazgi wyprowadzają mnie z równowagi', text: 'Łatwo wybucham na ludzi albo za kierownicą, a potem mam wyrzuty sumienia.', doctorReaction: 'Przewlekłe napięcie często objawia się właśnie drażliwością.', clinicalTag: 'drazliwosc', severityWeight: 2, suggestCategory: 'psychiatric' },
      { label: 'Tylko gdy ktoś przekracza granice', text: 'Zwykle jestem opanowany, chyba że ktoś mnie otwarcie prowokuje.', doctorReaction: 'To adekwatna reakcja obronna.', clinicalTag: 'kontrola_zlosci', severityWeight: 0 },
    ],
  },
  {
    id: 'q_social_support',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Czy masz choć jedną osobę, której możesz otwarcie zaufać?',
    topicTag: 'Sieć wsparcia',
    options: [
      { label: 'Nie mam nikogo takiego', text: 'Wszystko duszę w sobie i nie mam z kim szczerze porozmawiać.', doctorReaction: 'Brak powiernika pogłębia ciężar problemów. Tutaj masz bezpieczną przestrzeń.', clinicalTag: 'brak_wsparcia', severityWeight: 2 },
      { label: 'Mam znajomych lub bliskich', text: 'Tak, mam paczkę znajomych albo kogoś z rodziny, z kim mogę pogadać.', doctorReaction: 'Utrzymuj te relacje — to jeden z najlepszych buforów stresu.', clinicalTag: 'wsparcie_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_self_care',
    specialists: ['psychologist', 'gp'],
    question: 'Jak wygląda Twoja codzienna higiena, ruch i odpoczynek na świeżym powietrzu?',
    topicTag: 'Higiena i ruch',
    options: [
      { label: 'Zaniedbałem siebie przez ostatni czas', text: 'Brakuje mi chęci lub warunków na regularny prysznic, spacer i ruch.', doctorReaction: 'Proste czynności higieniczne i 20 minut spaceru potrafią wyraźnie poprawić nastrój.', clinicalTag: 'zaniedbanie_rutyny', severityWeight: 2 },
      { label: 'Chodzę na siłownię / spaceruję', text: 'Staram się ruszać i dbać o siebie każdego dnia.', doctorReaction: 'Regularny ruch świetnie obniża napięcie i wspiera sen.', clinicalTag: 'ruch_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_meds_attitude',
    specialists: ['psychiatrist', 'gp'],
    question: 'Jak podchodzisz do ewentualnego wsparcia lekami na receptę lub terapią?',
    topicTag: 'Plan leczenia',
    options: [
      { label: 'Jeśli trzeba, chcę bezpieczną receptę', text: 'Jeśli widzi Pan/Pani wskazania medyczne, jestem gotów przyjmować leki zgodnie z zaleceniami.', doctorReaction: 'Dobieram dawkę ostrożnie i bezpiecznie. Przypominam o przestrzeganiu dziennych limitów.', clinicalTag: 'zgoda_farmakoterapia', severityWeight: 2, suggestCategory: 'psychiatric' },
      { label: 'Wolę zacząć od terapii i łagodnych metod', text: 'Wolałbym najpierw pracować rozmową lub łagodnymi środkami bez recepty.', doctorReaction: 'Szanuję tę decyzję — rozpoczniemy od zaleceń niefarmakologicznych i obserwacji.', clinicalTag: 'preferuje_bez_rx', severityWeight: 1 },
    ],
  },
  {
    id: 'q_follow_up_progress',
    specialists: ['gp', 'psychologist', 'psychiatrist'],
    question: 'Patrząc na ostatnie dni — czy objawy, z którymi przychodzisz, słabną czy się nasilają?',
    topicTag: 'Dynamika objawów',
    options: [
      { label: 'Nasilają się i przeszkadzają w życiu', text: 'Z dnia na dzień jest coraz trudniej i objawy wyraźnie utrudniają mi funkcjonowanie.', doctorReaction: 'W takim razie nie odkładamy działania — dostosujemy leczenie już na dzisiejszej wizycie.', clinicalTag: 'progresja_objawow', severityWeight: 3 },
      { label: 'Stoją w miejscu', text: 'Nie jest gorzej, ale poprawy też specjalnie nie czuję.', doctorReaction: 'Warto lekko skorygować plan postępowania i umówić kontrolę za kilka dni.', clinicalTag: 'stagnacja', severityWeight: 2 },
      { label: 'Powoli jest lepiej', text: 'Czuję lekką poprawę względem poprzednich dni.', doctorReaction: 'To dobry kierunek. Kontynuuj dotychczasowe zalecenia.', clinicalTag: 'poprawa', severityWeight: 0 },
    ],
  },
  {
    id: 'q_caffeine_drinks',
    specialists: ['gp', 'psychiatrist'],
    question: 'Ile kawy, napojów energetycznych lub słodkich stymulantów wypijasz dziennie?',
    topicTag: 'Kofeina i stymulanty',
    options: [
      { label: 'Często wspomagam się energetykami', text: 'Ratuję się mocnymi napojami energetycznymi lub espresso, żeby nie zasnąć.', doctorReaction: 'Nadmierna kofeina maskuje zmęczenie, ale nasila lęk, drżenie i wieczorną bezsenność.', clinicalTag: 'nadmiar_kofeiny', severityWeight: 2, suggestCategory: 'sleep' },
      { label: 'Jedna kawa rano, bez przesady', text: 'Piję najwyżej jedną kawę rano i dużo wody.', doctorReaction: 'Rozsądna ilość — bezpieczna dla serca i snu.', clinicalTag: 'kofeina_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_chest_breathing',
    specialists: ['gp', 'psychiatrist'],
    question: 'Czy przy stresie lub wysiłku odczuwasz duszność albo ciężar w klatce piersiowej?',
    topicTag: 'Oddech i napięcie',
    options: [
      { label: 'Tak, płytki oddech przy napięciu', text: 'W nerwowych sytuacjach czuję gulę w gardle i płytki oddech.', doctorReaction: 'To częsty objaw somatyzacji lęku. Nauczymy się szybkiej regulacji oddechu.', clinicalTag: 'somatyzacja_oddech', severityWeight: 2, suggestCategory: 'psychiatric' },
      { label: 'Oddycham swobodnie', text: 'Nie mam duszności ani ucisku w klatce.', doctorReaction: 'Zapisuję prawidłowy oddech.', clinicalTag: 'oddech_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_guilt_shame',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Czy towarzyszy Ci silne poczucie winy lub surowa samokrytyka?',
    topicTag: 'Samoocena i wina',
    options: [
      { label: 'Tak, ciągle obwiniam siebie za błędy', text: 'Mam poczucie, że wszystko psuję i ciągle rozliczam siebie z przeszłych decyzji.', doctorReaction: 'Przeszłe błędy nie muszą definiować Twojej przyszłości. Zadbajmy o realistyczne spojrzenie na siebie.', clinicalTag: 'nadmierna_wina', severityWeight: 2 },
      { label: 'Czasami żałuję decyzji, ale idę dalej', text: 'Wyciągam wnioski i staram się poprawić sytuację.', doctorReaction: 'To dojrzała, konstruktywna postawa.', clinicalTag: 'samoocena_zdrowa', severityWeight: 0 },
    ],
  },
  {
    id: 'q_driving_focus',
    specialists: ['gp', 'psychiatrist'],
    question: 'Czy często prowadzisz samochód lub pracujesz w trasie i potrzebujesz pełnej ostrości wzroku oraz refleksu?',
    topicTag: 'Bezpieczeństwo w ruchu',
    options: [
      { label: 'Tak, dużo jeżdżę autem lub zawodowo', text: 'Regularnie prowadzę samochód, więc muszę unikać leków otępiających za dnia.', doctorReaction: 'To kluczowe — przy doborze leków unikamy środków upośledzających refleks w trakcie jazdy.', clinicalTag: 'kierowca_aktywny', severityWeight: 1 },
      { label: 'Poruszam się głównie pieszo / autobusem', text: 'Nie prowadzę często samochodu.', doctorReaction: 'Rozumiem, mamy dzięki temu większą elastyczność przy leczeniu wieczornym.', clinicalTag: 'pieszy', severityWeight: 0 },
    ],
  },
  {
    id: 'q_muscle_tension',
    specialists: ['gp', 'psychologist'],
    question: 'Czy czujesz sztywność karku, bóle pleców albo zgrzytanie zębami ze stresu?',
    topicTag: 'Napięcie mięśniowe',
    options: [
      { label: 'Tak, cały bark i kark mam jak ze stali', text: 'Czuję mocne spięcie barków i pleców, czasem promieniuje do głowy.', doctorReaction: 'Przewlekłe napięcie mięśniowe warto rozluźniać ruchem i doraźnym lekiem przeciwbólowym.', clinicalTag: 'napiecie_miesni', severityWeight: 2, suggestCategory: 'painkillers' },
      { label: 'Nie, mięśnie są rozluźnione', text: 'Nie mam sztywności ani bólu pleców.', doctorReaction: 'Dobrze to słyszeć.', clinicalTag: 'miesnie_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_future_plans',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Jak widzisz swoje najbliższe tygodnie — czy masz cel, do którego dążysz?',
    topicTag: 'Perspektywa i cele',
    options: [
      { label: 'Trudno mi planować cokolwiek na przód', text: 'Żyję tylko z dnia na dzień i nie widzę prostego wyjścia z obecnej sytuacji.', doctorReaction: 'Rozbijemy to na małe, osiągalne kroki na ten tydzień.', clinicalTag: 'brak_perspektywy', severityWeight: 2 },
      { label: 'Chcę wyjść na prostą / rozwinąć karierę', text: 'Mam konkretne plany — szukam stabilnego mieszkania, pracy i lepszej formy.', doctorReaction: 'Jasny cel bardzo wzmacnia motywację i odporność na kryzysy.', clinicalTag: 'motywacja_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_immune_recovery',
    specialists: ['gp'],
    question: 'Czy w ostatnich dniach marzłeś na zewnątrz lub pracowałeś w niesprzyjającej pogodzie?',
    topicTag: 'Ekspozycja na chłód',
    options: [
      { label: 'Tak, przemarzłem i przemokłem', text: 'Spędziłem sporo czasu na chłodzie i czuję, że łapie mnie przeziębienie.', doctorReaction: 'Organizm potrzebuje teraz ciepła, snu i szybkiego zbicia stanu zapalnego.', clinicalTag: 'wychlodzenie', severityWeight: 2, suggestCategory: 'cold_fever' },
      { label: 'Nie, przebywam głównie w ciepłych miejscach', text: 'Nie byłem długo na mrozie ani deszczu.', doctorReaction: 'Dobrze, to zmniejsza ryzyko ostrej infekcji.', clinicalTag: 'cieplo_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_skin_rash',
    specialists: ['gp'],
    question: 'Czy zauważyłeś zmiany skórne, świąd lub pokrzywkę po nowych produktach?',
    topicTag: 'Objawy skórne',
    options: [
      { label: 'Tak, swędząca wysypka i zaczerwienienie', text: 'Swędzi mnie skóra na przedramionach i mam drobne zaczerwienienia.', doctorReaction: 'Może to być kontaktowa reakcja alergiczna — włączymy lek przeciwhistaminowy.', clinicalTag: 'wysypka_alergia', severityWeight: 2, suggestCategory: 'allergy' },
      { label: 'Skóra jest czysta', text: 'Nie zauważyłem żadnej wysypki.', doctorReaction: 'Zapisuję brak zmian skórnych.', clinicalTag: 'skora_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_medication_adherence',
    specialists: ['psychiatrist', 'gp'],
    question: 'Czy pamiętasz o przestrzeganiu dawek przyjmowanych leków i unikaniu ich mieszania?',
    topicTag: 'Bezpieczeństwo farmakoterapii',
    options: [
      { label: 'Tak, ściśle trzymam się dawek z ulotki', text: 'Zawsze pilnuję limitów dziennych i nie łączę leków bez konsultacji.', doctorReaction: 'Bardzo odpowiedzialnie — to podstawa bezpiecznego leczenia.', clinicalTag: 'bezpieczne_leki', severityWeight: 0 },
      { label: 'Czasem gubię się co i kiedy brać', text: 'Zdarza się, że nie wiem dokładnie po jakim czasie mogę wziąć kolejną dawkę.', doctorReaction: 'Wszystkie aktywne recepty oraz limity dawek możesz sprawdzać w telefonie w aplikacji Zdrowie i pomoc.', clinicalTag: 'edukacja_lekowa', severityWeight: 1 },
    ],
  },
  {
    id: 'q_eye_night_glare',
    specialists: ['gp'],
    question: 'Czy podczas jazdy nocą światła aut powodują u Ciebie dyskomfort lub łzawienie oczu?',
    topicTag: 'Komfort wzrokowy',
    options: [
      { label: 'Tak, oczy szybko się męczą i łzawią', text: 'Reflektory innych aut mocno mnie rażą i czuję piasek pod powiekami.', doctorReaction: 'Przesuszona rogówka daje właśnie takie objawy — krople nawilżające pomogą niemal od razu.', clinicalTag: 'piasek_w_oczach', severityWeight: 2, suggestCategory: 'eye_drops' },
      { label: 'Nie, widzę wyraźnie nawet po zmroku', text: 'Nie odczuwam zmęczenia wzroku przy światłach.', doctorReaction: 'Świetnie, układ wzrokowy dobrze sobie radzi.', clinicalTag: 'wzrok_noc_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_crisis_help',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Czy oprócz leczenia medycznego potrzebujesz teraz także doraźnej pomocy socjalnej lub noclegu?',
    topicTag: 'Wsparcie instytucjonalne',
    options: [
      { label: 'Tak, pilnie potrzebuję schronienia lub wsparcia', text: 'Moja sytuacja materialna jest trudna i przydałoby się wsparcie z MOPS albo miejsce w schronisku.', doctorReaction: 'Odnotowuję wskazanie do pomocy socjalnej — na Bulwarze Południowym działa MOPS, a na Alei Parkowej Schronisko „Przystań”.', clinicalTag: 'potrzeba_mops', severityWeight: 2 },
      { label: 'Nie, zaplecze bytowe mam zabezpieczone', text: 'Pod kątem mieszkania i utrzymania radzę sobie sam.', doctorReaction: 'W porządku, skupimy się więc wyłącznie na Twoim zdrowiu i samopoczuciu.', clinicalTag: 'byt_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_memory_check_gp',
    specialists: ['gp'],
    question: 'Czy ostatnio gorzej znosisz wysiłek fizyczny lub szybko brakuje Ci tchu na schodach?',
    topicTag: 'Wydolność fizyczna',
    options: [
      { label: 'Tak, szybko się męczę i łapię zadyszkę', text: 'Czuję ogólne osłabienie i zadyszkę przy zwykłym marszu.', doctorReaction: 'Zbadamy podstawowe przyczyny: niedobór snu, przebyte przeziębienie lub przeciążenie.', clinicalTag: 'spadek_wydolnosci', severityWeight: 2 },
      { label: 'Kondycja jest dobra', text: 'Nie mam zadyszki, czuję się sprawny fizycznie.', doctorReaction: 'Bardzo dobry znak.', clinicalTag: 'kondycja_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_psych_checkup_reflection',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Co chciałbyś przede wszystkim zmienić w swoim funkcjonowaniu w ciągu najbliższego miesiąca?',
    topicTag: 'Cel terapeutyczny',
    options: [
      { label: 'Odzyskać spokojny sen i przestać się zamartwiać', text: 'Chcę przesypiać noce i nie budzić się z uczuciem ciągłego niepokoju.', doctorReaction: 'To jasny, mierzalny cel. Połączymy regularny rytm dnia z odpowiednim wsparciem.', clinicalTag: 'cel_sen_spokoj', severityWeight: 2, suggestCategory: 'sleep' },
      { label: 'Opanować stres i poprawić relacje', text: 'Chcę lepiej panować nad nerwami, odbudować relacje i wrócić na właściwe tory.', doctorReaction: 'Bardzo dobry plan pracy terapeutycznej. Będziemy wracać do tego tematu przy kolejnej wizycie.', clinicalTag: 'cel_relacje', severityWeight: 1 },
    ],
  },
];

// Guarantee >= 30 questions easily (currently 30 exact — let's add 6 more for 36 total!)
CLINIC_QA_BANK.push(
  {
    id: 'q_cold_sweats',
    specialists: ['gp', 'psychiatrist'],
    question: 'Czy zdarzają Ci się zimne poty lub drżenie rąk bez wyraźnej przyczyny?',
    topicTag: 'Objawy wegetatywne',
    options: [
      { label: 'Tak, przy stresie albo zmęczeniu', text: 'Kiedy jestem mocno spięty albo niewyspany, drżą mi dłonie.', doctorReaction: 'Układ współczulny reaguje nadmiernym pobudzeniem. Warto go stopniowo wyciszać.', clinicalTag: 'drzenie_wegetatywne', severityWeight: 2, suggestCategory: 'psychiatric' },
      { label: 'Nie obserwuję takich objawów', text: 'Nie mam drżenia rąk ani zimnych potów.', doctorReaction: 'Dobrze, układ autonomiczny pracuje spokojnie.', clinicalTag: 'wegetatywny_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_hydration',
    specialists: ['gp'],
    question: 'Ile czystej wody wypijasz w ciągu dnia?',
    topicTag: 'Nawodnienie',
    options: [
      { label: 'Zdecydowanie za mało, głównie kawa/napoje', text: 'Piję mało zwykłej wody, czasem przypominam sobie dopiero wieczorem.', doctorReaction: 'Odwodnienie to jedna z najczęstszych przyczyn bólów głowy i zmęczenia oczu.', clinicalTag: 'odwodnienie', severityWeight: 1, suggestCategory: 'painkillers' },
      { label: 'Około 1,5–2 litry wody dziennie', text: 'Staram się pilnować regularnego picia wody.', doctorReaction: 'Bardzo dobrze — to pomaga każdej terapii.', clinicalTag: 'nawodnienie_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_work_night_shifts',
    specialists: ['gp', 'psychiatrist', 'psychologist'],
    question: 'Czy zdarza Ci się pracować lub aktywnie działać w późnych godzinach nocnych?',
    topicTag: 'Rytm okołodobowy',
    options: [
      { label: 'Tak, często jestem aktywny nocą', text: 'Chodzę spać nad ranem i mój zegar biologiczny jest zupełnie rozregulowany.', doctorReaction: 'Rozregulowany rytm dobowy zaburza wydzielanie melatoniny i regenerację mózgu.', clinicalTag: 'praca_nocna', severityWeight: 2, suggestCategory: 'sleep' },
      { label: 'Staram się kłaść przed północą', text: 'Zazwyczaj śpię w nocy.', doctorReaction: 'To najlepsze ustawienie dla organizmu.', clinicalTag: 'rytm_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_stomach_stress_link',
    specialists: ['gp', 'psychologist'],
    question: 'Czy przed stresującymi sytuacjami odczuwasz ból lub skurcze żołądka?',
    topicTag: 'Oś jelita–mózg',
    options: [
      { label: 'Tak, stres od razu idzie mi w brzuch', text: 'Przed ważnymi rozmowami albo wizytami czuję silny skurcz żołądka i nudności.', doctorReaction: 'Żołądek bardzo silnie reaguje na stres. Poza łagodzeniem skurczów warto obniżać napięcie ogólne.', clinicalTag: 'zoladek_stresowy', severityWeight: 2, suggestCategory: 'stomach' },
      { label: 'Nie, stres nie wpływa na brzuch', text: 'Nie mam takich dolegliwości przed wyjściem.', doctorReaction: 'Zapisuję brak objawów ze strony osi trzewnej.', clinicalTag: 'zoladek_spokojny', severityWeight: 0 },
    ],
  },
  {
    id: 'q_overthinking',
    specialists: ['psychologist', 'psychiatrist'],
    question: 'Czy analizujesz w kółko te same negatywne myśli bez możliwości ich zatrzymania?',
    topicTag: 'Ruminacje myślowe',
    options: [
      { label: 'Tak, myśli kręcą się bez końca', text: 'Ciągle wracam do niepowodzeń i czarnych scenariuszy, nie mogę wyłączyć głowy.', doctorReaction: 'Ruminacje wyczerpują energię psychiczną i utrudniają zasypianie. Przepracujemy techniki zatrzymania tej pętli.', clinicalTag: 'ruminacje', severityWeight: 3, suggestCategory: 'psychiatric' },
      { label: 'Czasem, ale potrafię się zająć czymś innym', text: 'Potrafię przekierować uwagę na konkretne zadanie.', doctorReaction: 'To cenna umiejętność regulacji uwagi.', clinicalTag: 'uwaga_ok', severityWeight: 0 },
    ],
  },
  {
    id: 'q_seasonal_eyes_pollen',
    specialists: ['gp'],
    question: 'Czy po spacerze na zewnątrz oczy zaczynają Cię swędzieć razem z katarem?',
    topicTag: 'Alergia wziewno-oczna',
    options: [
      { label: 'Tak, zwłaszcza w wietrzne dni', text: 'Wtedy jednocześnie łzawią mi oczy i leci wodnisty katar z nosa.', doctorReaction: 'To klasyczny zespół alergiczny oczu i zatok — dobrze sprawdzą się krople przeciwalergiczne oraz tabletka na alergię.', clinicalTag: 'alergia_oczna', severityWeight: 2, suggestCategory: 'eye_drops' },
      { label: 'Nie zauważyłem takiej zależności', text: 'Spacery dobrze mi służą bez objawów uczulenia.', doctorReaction: 'W porządku, dziękuję za informację.', clinicalTag: 'spacery_ok', severityWeight: 0 },
    ],
  }
);

// ============================================================================
// 3. STATE INTERFACES
// ============================================================================

export interface ActiveSymptomRecord {
  id: PlayerSymptomId;
  label: string;
  severity: number; // 1..100
  onsetDate: string;
}

export interface ClinicAppointment {
  id: string;
  specialistType: SpecialistType;
  specialistLabel: string;
  doctorName: string;
  roomLabel: string;
  source: 'reception' | 'phone';
  date: string; // YYYY-MM-DD
  hour: string; // HH:MM
  price: number;
  paid: boolean;
  status: 'scheduled' | 'completed' | 'missed';
  bookedDate: string;
  summaryNote?: string;
}

export interface PrescriptionRecord {
  id: string;
  medicationId: string;
  medicationName: string;
  categoryLabel: string;
  doctorName: string;
  specialistType: SpecialistType;
  issuedDate: string;
  expiresDate: string;
  refillsRemaining: number;
  maxRefills: number;
  status: 'active' | 'used' | 'expired';
  clinicalNote: string;
}

export interface ConsultationMessage {
  id: string;
  role: 'doctor' | 'patient';
  senderName: string;
  text: string;
  date: string;
  timeMinutes: number;
  questionId?: string;
}

export interface ConsultationMemoryRecord {
  specialistType: SpecialistType;
  doctorName: string;
  visitsCount: number;
  lastVisitDate: string | null;
  rememberedTopics: string[];
  rememberedSymptoms: string[];
  lastSummary: string;
  therapyRecommendation: string;
  followUpSuggested: boolean;
  followUpDaysHint: number;
  transcript: ConsultationMessage[];
}

export type MopsCaseType =
  | 'report_homeless'
  | 'financial_aid'
  | 'food_aid'
  | 'shelter_referral'
  | 'housing_help'
  | 'job_help';

export interface MopsCaseRecord {
  id: string;
  caseNumber: string;
  caseType: MopsCaseType;
  title: string;
  date: string;
  decision: 'Przyznano' | 'Odmowa' | 'Zarejestrowano';
  summary: string;
  amountGranted?: number;
}

export interface MopsState {
  homelessnessRegistered: boolean;
  homelessnessRegisteredDate: string | null;
  lastFinancialAidDate: string | null;
  lastFoodAidDate: string | null;
  shelterReferralUntilDate: string | null;
  housingBonusAvailable: boolean; // +600 PLN MOPS housing deposit support unlocked
  housingHelpLastDate: string | null;
  jobHelpLastDate: string | null;
  totalFinancialAidReceived: number;
  casesHistory: MopsCaseRecord[];
}

export interface ShelterState {
  activeBedDate: string | null;
  checkInsCount: number;
  lastMealDate: string | null;
  lastShowerDate: string | null;
  lastLaundryDate: string | null;
  lastSleptNightDate: string | null;
  backupFacilitySuggested: string | null;
}

export interface HealthAndWelfareState {
  activeSymptoms: ActiveSymptomRecord[];
  dailyMedicationDoses: {
    date: string;
    counts: Record<string, number>;
    lastUseGameTotalMinutes: Record<string, number>;
  };
  dailyPharmacyPurchases: {
    date: string;
    counts: Record<string, number>;
  };
  activeMedicationEffects: Array<{
    medicationId: string;
    medicationName: string;
    expiresDate: string;
    effectLabel: string;
  }>;
  appointments: ClinicAppointment[];
  prescriptions: PrescriptionRecord[];
  consultationMemories: Record<SpecialistType, ConsultationMemoryRecord>;
  mops: MopsState;
  shelter: ShelterState;
}

// ============================================================================
// 4. INITIALIZATION & NORMALIZATION
// ============================================================================

function createEmptyMemory(type: SpecialistType): ConsultationMemoryRecord {
  const doc = CLINIC_DOCTORS[type];
  return {
    specialistType: type,
    doctorName: doc.doctorName,
    visitsCount: 0,
    lastVisitDate: null,
    rememberedTopics: [],
    rememberedSymptoms: [],
    lastSummary: '',
    therapyRecommendation: '',
    followUpSuggested: false,
    followUpDaysHint: 7,
    transcript: [],
  };
}

export function createInitialHealthAndWelfareState(currentDate: string): HealthAndWelfareState {
  return {
    activeSymptoms: [],
    dailyMedicationDoses: {
      date: currentDate,
      counts: {},
      lastUseGameTotalMinutes: {},
    },
    dailyPharmacyPurchases: {
      date: currentDate,
      counts: {},
    },
    activeMedicationEffects: [],
    appointments: [],
    prescriptions: [],
    consultationMemories: {
      gp: createEmptyMemory('gp'),
      psychologist: createEmptyMemory('psychologist'),
      psychiatrist: createEmptyMemory('psychiatrist'),
    },
    mops: {
      homelessnessRegistered: false,
      homelessnessRegisteredDate: null,
      lastFinancialAidDate: null,
      lastFoodAidDate: null,
      shelterReferralUntilDate: null,
      housingBonusAvailable: false,
      housingHelpLastDate: null,
      jobHelpLastDate: null,
      totalFinancialAidReceived: 0,
      casesHistory: [],
    },
    shelter: {
      activeBedDate: null,
      checkInsCount: 0,
      lastMealDate: null,
      lastShowerDate: null,
      lastLaundryDate: null,
      lastSleptNightDate: null,
      backupFacilitySuggested: null,
    },
  };
}

export function getHealthAndWelfareState(save: SaveGame): HealthAndWelfareState {
  const safeDate = save.currentDate || '2026-09-01';
  const base = createInitialHealthAndWelfareState(safeDate);
  const raw = save.healthAndWelfare;
  if (!raw || typeof raw !== 'object') return base;

  const normalizeMemory = (type: SpecialistType): ConsultationMemoryRecord => {
    const m = raw.consultationMemories?.[type];
    const empty = createEmptyMemory(type);
    if (!m || typeof m !== 'object') return empty;
    return {
      specialistType: type,
      doctorName: typeof m.doctorName === 'string' ? m.doctorName : empty.doctorName,
      visitsCount: Math.max(0, Math.round(Number(m.visitsCount) || 0)),
      lastVisitDate: typeof m.lastVisitDate === 'string' ? m.lastVisitDate : null,
      rememberedTopics: Array.isArray(m.rememberedTopics) ? m.rememberedTopics.slice(-16) : [],
      rememberedSymptoms: Array.isArray(m.rememberedSymptoms) ? m.rememberedSymptoms.slice(-16) : [],
      lastSummary: typeof m.lastSummary === 'string' ? m.lastSummary : '',
      therapyRecommendation: typeof m.therapyRecommendation === 'string' ? m.therapyRecommendation : '',
      followUpSuggested: Boolean(m.followUpSuggested),
      followUpDaysHint: Math.max(1, Math.round(Number(m.followUpDaysHint) || 7)),
      transcript: Array.isArray(m.transcript) ? m.transcript.slice(-28) : [],
    };
  };

  const dailyDoses =
    raw.dailyMedicationDoses && raw.dailyMedicationDoses.date === safeDate
      ? {
          date: safeDate,
          counts: { ...(raw.dailyMedicationDoses.counts || {}) },
          lastUseGameTotalMinutes: { ...(raw.dailyMedicationDoses.lastUseGameTotalMinutes || {}) },
        }
      : base.dailyMedicationDoses;

  const dailyPurchases =
    raw.dailyPharmacyPurchases && raw.dailyPharmacyPurchases.date === safeDate
      ? {
          date: safeDate,
          counts: { ...(raw.dailyPharmacyPurchases.counts || {}) },
        }
      : base.dailyPharmacyPurchases;

  return {
    activeSymptoms: Array.isArray(raw.activeSymptoms)
      ? raw.activeSymptoms.filter((s) => s && typeof s.id === 'string' && s.severity > 0).slice(0, 7)
      : [],
    dailyMedicationDoses: dailyDoses,
    dailyPharmacyPurchases: dailyPurchases,
    activeMedicationEffects: Array.isArray(raw.activeMedicationEffects)
      ? raw.activeMedicationEffects.filter((e) => e && e.expiresDate >= safeDate).slice(0, 12)
      : [],
    appointments: Array.isArray(raw.appointments) ? raw.appointments.slice(0, 40) : [],
    prescriptions: Array.isArray(raw.prescriptions) ? raw.prescriptions.slice(0, 40) : [],
    consultationMemories: {
      gp: normalizeMemory('gp'),
      psychologist: normalizeMemory('psychologist'),
      psychiatrist: normalizeMemory('psychiatrist'),
    },
    mops: {
      homelessnessRegistered: Boolean(raw.mops?.homelessnessRegistered),
      homelessnessRegisteredDate:
        typeof raw.mops?.homelessnessRegisteredDate === 'string'
          ? raw.mops.homelessnessRegisteredDate
          : null,
      lastFinancialAidDate:
        typeof raw.mops?.lastFinancialAidDate === 'string' ? raw.mops.lastFinancialAidDate : null,
      lastFoodAidDate:
        typeof raw.mops?.lastFoodAidDate === 'string' ? raw.mops.lastFoodAidDate : null,
      shelterReferralUntilDate:
        typeof raw.mops?.shelterReferralUntilDate === 'string'
          ? raw.mops.shelterReferralUntilDate
          : null,
      housingBonusAvailable: Boolean(raw.mops?.housingBonusAvailable),
      housingHelpLastDate:
        typeof raw.mops?.housingHelpLastDate === 'string' ? raw.mops.housingHelpLastDate : null,
      jobHelpLastDate:
        typeof raw.mops?.jobHelpLastDate === 'string' ? raw.mops.jobHelpLastDate : null,
      totalFinancialAidReceived: Math.max(0, round2(Number(raw.mops?.totalFinancialAidReceived) || 0)),
      casesHistory: Array.isArray(raw.mops?.casesHistory) ? raw.mops.casesHistory.slice(0, 50) : [],
    },
    shelter: {
      activeBedDate:
        typeof raw.shelter?.activeBedDate === 'string' ? raw.shelter.activeBedDate : null,
      checkInsCount: Math.max(0, Math.round(Number(raw.shelter?.checkInsCount) || 0)),
      lastMealDate: typeof raw.shelter?.lastMealDate === 'string' ? raw.shelter.lastMealDate : null,
      lastShowerDate:
        typeof raw.shelter?.lastShowerDate === 'string' ? raw.shelter.lastShowerDate : null,
      lastLaundryDate:
        typeof raw.shelter?.lastLaundryDate === 'string' ? raw.shelter.lastLaundryDate : null,
      lastSleptNightDate:
        typeof raw.shelter?.lastSleptNightDate === 'string' ? raw.shelter.lastSleptNightDate : null,
      backupFacilitySuggested:
        typeof raw.shelter?.backupFacilitySuggested === 'string'
          ? raw.shelter.backupFacilitySuggested
          : null,
    },
  };
}

// Helper for inventory bridge (without circular imports into realEstate.ts)
export function getMedicationAsInventorySpec(id: string) {
  const med = getMedicationById(id);
  if (!med) return undefined;
  return {
    id: med.id,
    name: med.name,
    price: med.price,
    category: 'medicine' as const,
    icon: med.icon,
    requiresAdult: false,
    isAlcohol: false,
    actionVerb: 'Użyj' as const,
    effectSummary: med.effectSummary,
    intoxDelta: 0,
    energyDelta: med.energyDelta,
    restDelta: med.restDelta,
    stressDelta: med.stressDelta,
    description: `${med.description} (Limit: ${med.dailyDoseLimit}× dziennie · ${med.requiresPrescription ? 'Na receptę' : 'Bez recepty'}).`,
  };
}

// ============================================================================
// 5. MONEY & EVENT HELPERS (ALIGNED WITH GAME FINANCES)
// ============================================================================

function deductPlayerMoney(
  state: SaveGame,
  amount: number,
  method: 'bank' | 'cash',
  title: string,
  counterparty: string,
  category: TransactionCategory = 'living'
): { nextState: SaveGame; error?: string } {
  const safeAmt = round2(Math.max(0, amount));
  if (safeAmt <= 0) return { nextState: state };

  if (method === 'bank') {
    if (state.bankAccountBlockedUntilDate && state.currentDate < state.bankAccountBlockedUntilDate) {
      return {
        nextState: state,
        error: `Konto w mBanku jest zablokowane do ${state.bankAccountBlockedUntilDate}. Zapłać gotówką.`,
      };
    }
    const avail = round2(state.bankBalance ?? state.balance ?? 0);
    if (avail < safeAmt) {
      return {
        nextState: state,
        error: `Brak środków na koncie bankowym (potrzeba ${formatPLN(safeAmt)}, masz ${formatPLN(avail)}).`,
      };
    }
    const nextBank = round2(avail - safeAmt);
    const tx: BankTransaction = {
      id: uid('tx_hw'),
      date: state.currentDate,
      title,
      counterparty,
      amount: -safeAmt,
      balanceAfter: nextBank,
      category,
    };
    return {
      nextState: {
        ...state,
        bankBalance: nextBank,
        balance: nextBank,
        transactions: [tx, ...(state.transactions || [])].slice(0, 140),
      },
    };
  }

  const availCash = round2(state.cashBalance ?? 0);
  if (availCash < safeAmt) {
    return {
      nextState: state,
      error: `Brak gotówki w portfelu (potrzeba ${formatPLN(safeAmt)}, masz ${formatPLN(availCash)}).`,
    };
  }
  const nextCash = round2(availCash - safeAmt);
  return {
    nextState: {
      ...state,
      cashBalance: nextCash,
      cash: nextCash,
    },
  };
}

function grantPlayerMoney(
  state: SaveGame,
  amount: number,
  method: 'bank' | 'cash',
  title: string,
  counterparty = 'MOPS Miejski Ośrodek Pomocy Społecznej'
): SaveGame {
  const safeAmt = round2(Math.max(0, amount));
  if (safeAmt <= 0) return state;
  if (method === 'bank') {
    const nextBank = round2((state.bankBalance ?? state.balance ?? 0) + safeAmt);
    const tx: BankTransaction = {
      id: uid('tx_mops'),
      date: state.currentDate,
      title,
      counterparty,
      amount: safeAmt,
      balanceAfter: nextBank,
      category: 'event',
    };
    return {
      ...state,
      bankBalance: nextBank,
      balance: nextBank,
      transactions: [tx, ...(state.transactions || [])].slice(0, 140),
    };
  }
  const nextCash = round2((state.cashBalance ?? 0) + safeAmt);
  return {
    ...state,
    cashBalance: nextCash,
    cash: nextCash,
  };
}

function pushEvent(
  state: SaveGame,
  text: string,
  tone: LifeEventItem['tone'] = 'neutral',
  amount?: number
): SaveGame {
  const item: LifeEventItem = {
    id: uid('ev_hw'),
    date: state.currentDate,
    title: text.length > 72 ? `${text.slice(0, 69)}...` : text,
    description: text,
    tone,
    ...(typeof amount === 'number' ? { amount } : {}),
  };
  return {
    ...state,
    events: [item, ...(state.events || [])].slice(0, 120),
  };
}

function getGameTotalMinutes(state: SaveGame): number {
  const baseDay = diffDaysISO('2020-01-01', state.currentDate);
  return baseDay * 1440 + Math.round(state.currentTimeMinutes || 0);
}

function deterministicSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// ============================================================================
// 6. PHARMACY & MEDICATION CONSUMPTION ENGINE
// ============================================================================

export function getPharmacyStockForDay(state: SaveGame, medId: string): number {
  const med = getMedicationById(medId);
  if (!med) return 0;
  const hw = getHealthAndWelfareState(state);
  const seed = deterministicSeed(`${state.currentDate}:${med.id}`);
  // Occasional shortage (about ~10% chance for Rx/specialty stock to be low or temporarily out of stock)
  const shortageRoll = seed % 20;
  let initialStock = med.baseStock;
  if (med.requiresPrescription && shortageRoll === 0) {
    initialStock = 0; // "Chwilowy brak w hurtowni — dostawa jutro"
  } else if (shortageRoll <= 2) {
    initialStock = Math.max(1, Math.floor(med.baseStock * 0.45));
  }
  const boughtToday =
    hw.dailyPharmacyPurchases.date === state.currentDate
      ? hw.dailyPharmacyPurchases.counts[medId] || 0
      : 0;
  return Math.max(0, initialStock - boughtToday);
}

export function getActivePrescriptionForMed(
  state: SaveGame,
  medId: string
): PrescriptionRecord | null {
  const hw = getHealthAndWelfareState(state);
  return (
    hw.prescriptions.find(
      (rx) =>
        rx.medicationId === medId &&
        rx.status === 'active' &&
        rx.refillsRemaining > 0 &&
        rx.expiresDate >= state.currentDate
    ) ?? null
  );
}

export function buyPharmacyMedication(
  state: SaveGame,
  medId: string,
  quantity: number,
  method: 'bank' | 'cash',
  maxBackpackCap = 24
): { nextState: SaveGame; error?: string; message?: string } {
  const med = getMedicationById(medId);
  if (!med) return { nextState: state, error: 'Nie znaleziono wybranego leku w katalogu apteki.' };

  const qty = clamp(Math.floor(quantity), 1, 5);
  const stock = getPharmacyStockForDay(state, medId);
  if (stock <= 0) {
    return {
      nextState: state,
      error: `${med.name} jest dziś chwilowo niedostępny w aptece. Dostawa planowana jest na jutro.`,
    };
  }
  if (qty > stock) {
    return {
      nextState: state,
      error: `W aptece pozostało dziś tylko ${stock} op. leku ${med.name}.`,
    };
  }

  const hw = getHealthAndWelfareState(state);
  let nextPrescriptions = [...hw.prescriptions];

  if (med.requiresPrescription) {
    const activeRx = getActivePrescriptionForMed(state, med.id);
    if (!activeRx) {
      return {
        nextState: state,
        error: `Lek „${med.name}” wymaga ważnej e-Recepty od lekarza z Przychodni (${med.prescriberTypes.map((t) => CLINIC_DOCTORS[t].specialistLabel).join(' / ')}).`,
      };
    }
    if (qty > activeRx.refillsRemaining) {
      return {
        nextState: state,
        error: `Na aktywnej e-Recepcie pozostało tylko ${activeRx.refillsRemaining} op. do wykupienia.`,
      };
    }
    nextPrescriptions = nextPrescriptions.map((rx) => {
      if (rx.id !== activeRx.id) return rx;
      const left = rx.refillsRemaining - qty;
      return {
        ...rx,
        refillsRemaining: left,
        status: left <= 0 ? 'used' : 'active',
      };
    });
  }

  const curBackpack: BackpackItemStack[] = Array.isArray(state.backpack)
    ? state.backpack.map((b) => ({ ...b }))
    : [];
  const currentTotal = curBackpack.reduce((s, b) => s + Math.max(0, b.quantity), 0);
  if (currentTotal + qty > maxBackpackCap) {
    return {
      nextState: state,
      error: `Brak miejsca w Plecaku (${currentTotal}/${maxBackpackCap} szt.). Zwolnij miejsce lub kup mniej opakowań.`,
    };
  }

  const totalCost = round2(med.price * qty);
  const payRes = deductPlayerMoney(
    state,
    totalCost,
    method,
    `Apteka „Zdrowie 24h”: ${med.name} ×${qty}`,
    'Apteka Miejska „Zdrowie 24h”',
    'living'
  );
  if (payRes.error) {
    return { nextState: state, error: payRes.error };
  }

  const existingIdx = curBackpack.findIndex((b) => b.itemId === med.id);
  if (existingIdx >= 0) {
    curBackpack[existingIdx].quantity += qty;
  } else {
    curBackpack.push({ itemId: med.id, quantity: qty });
  }

  const prevPurchases =
    hw.dailyPharmacyPurchases.date === state.currentDate ? hw.dailyPharmacyPurchases.counts : {};

  let next: SaveGame = {
    ...payRes.nextState,
    backpack: curBackpack,
    healthAndWelfare: {
      ...hw,
      prescriptions: nextPrescriptions,
      dailyPharmacyPurchases: {
        date: state.currentDate,
        counts: {
          ...prevPurchases,
          [med.id]: (prevPurchases[med.id] || 0) + qty,
        },
      },
    },
  };

  next = pushEvent(
    next,
    `💊 Kupiono w Aptece: ${med.name} (×${qty}) za ${formatPLN(totalCost)}${med.requiresPrescription ? ' [zrealizowano e-Receptę]' : ''}.`
  );

  return {
    nextState: next,
    message: `Kupiono ${med.name} (×${qty}) za ${formatPLN(totalCost)}. Lek trafił do Twojego Plecaka (🎒).`,
  };
}

export function getMedicationDosesUsedToday(state: SaveGame, medId: string): number {
  const hw = getHealthAndWelfareState(state);
  if (hw.dailyMedicationDoses.date !== state.currentDate) return 0;
  return hw.dailyMedicationDoses.counts[medId] || 0;
}

export function consumeMedicationEffect(
  state: SaveGame,
  medId: string
): {
  nextState: SaveGame;
  error?: string;
  bubbleText: string;
  effectDetail: string;
} {
  const med = getMedicationById(medId);
  if (!med) {
    return {
      nextState: state,
      error: 'Nie rozpoznano tego preparatu medycznego.',
      bubbleText: '',
      effectDetail: '',
    };
  }

  const hw = getHealthAndWelfareState(state);
  const dosesToday = getMedicationDosesUsedToday(state, med.id);
  if (dosesToday >= med.dailyDoseLimit) {
    return {
      nextState: state,
      error: `Osiągnięto bezpieczny dzienny limit dawkowania leku ${med.name} (${dosesToday}/${med.dailyDoseLimit} na dobę). Przedawkowanie jest niebezpieczne!`,
      bubbleText: '',
      effectDetail: '',
    };
  }

  const totalMinNow = getGameTotalMinutes(state);
  const lastUseMin = hw.dailyMedicationDoses.lastUseGameTotalMinutes[med.id];
  if (typeof lastUseMin === 'number' && totalMinNow - lastUseMin < med.cooldownMinutes) {
    const waitMin = Math.ceil(med.cooldownMinutes - (totalMinNow - lastUseMin));
    const waitH = Math.floor(waitMin / 60);
    const waitM = waitMin % 60;
    return {
      nextState: state,
      error: `Zbyt wcześnie na kolejną dawkę leku ${med.name}. Odczekaj jeszcze ${waitH > 0 ? `${waitH} godz. ` : ''}${waitM} min.`,
      bubbleText: '',
      effectDetail: '',
    };
  }

  // Relieve matching symptom
  let symptomNote = '';
  const nextSymptoms: ActiveSymptomRecord[] = [];
  for (const sym of hw.activeSymptoms) {
    if (sym.id === med.relievesSymptom) {
      const remaining = Math.max(0, sym.severity - med.symptomReliefPower);
      if (remaining > 10) {
        nextSymptoms.push({ ...sym, severity: remaining });
        symptomNote = `Złagodzono: ${sym.label}`;
      } else {
        symptomNote = `Wyleczono objaw: ${sym.label}`;
      }
    } else {
      nextSymptoms.push(sym);
    }
  }

  const prevRest = typeof state.restLevel === 'number' ? state.restLevel : 92;
  const prevAnxiety = typeof state.anxietyLevel === 'number' ? state.anxietyLevel : 0;
  const prevHappy = typeof state.happiness === 'number' ? state.happiness : 50;

  const nextEnergy = clamp(Math.round(state.energy + med.energyDelta), 0, 100);
  const nextRest = clamp(round2(prevRest + med.restDelta), 0, 100);
  const nextStress = clamp(Math.round(state.stress + med.stressDelta), 0, 100);
  const nextAnxiety = clamp(Math.round(prevAnxiety + med.anxietyDelta), 0, 100);
  const nextHappy = clamp(Math.round(prevHappy + med.happinessDelta), 0, 100);

  const prevCounts =
    hw.dailyMedicationDoses.date === state.currentDate ? hw.dailyMedicationDoses.counts : {};
  const prevMinutes =
    hw.dailyMedicationDoses.date === state.currentDate
      ? hw.dailyMedicationDoses.lastUseGameTotalMinutes
      : {};

  const nextEffects = [
    {
      medicationId: med.id,
      medicationName: med.name,
      expiresDate: addDaysISO(state.currentDate, 1),
      effectLabel: med.effectSummary,
    },
    ...hw.activeMedicationEffects.filter((e) => e.medicationId !== med.id),
  ].slice(0, 8);

  let next: SaveGame = {
    ...state,
    energy: nextEnergy,
    restLevel: nextRest,
    stress: nextStress,
    anxietyLevel: nextAnxiety,
    happiness: nextHappy,
    healthAndWelfare: {
      ...hw,
      activeSymptoms: nextSymptoms,
      activeMedicationEffects: nextEffects,
      dailyMedicationDoses: {
        date: state.currentDate,
        counts: { ...prevCounts, [med.id]: dosesToday + 1 },
        lastUseGameTotalMinutes: { ...prevMinutes, [med.id]: totalMinNow },
      },
    },
  };

  next = pushEvent(
    next,
    `${med.icon} Zażyto lek: ${med.name} (${dosesToday + 1}/${med.dailyDoseLimit} dzisiaj)${symptomNote ? ` — ${symptomNote}` : ''}.`
  );

  const details: string[] = [];
  if (symptomNote) details.push(symptomNote);
  if (med.stressDelta < 0) details.push(`Stres ${med.stressDelta}`);
  if (med.anxietyDelta < 0) details.push(`Lęki ${med.anxietyDelta}`);
  if (med.restDelta >= 6) details.push(`Sen +${med.restDelta}%`);

  return {
    nextState: next,
    bubbleText: `${med.icon} Zażyto: ${med.name}`,
    effectDetail: details.length > 0 ? ` · ${details.join(' · ')}` : '',
  };
}

// ============================================================================
// 7. CLINIC: APPOINTMENTS, PRESCRIPTIONS & CONSULTATIONS
// ============================================================================

export function bookClinicAppointment(
  state: SaveGame,
  params: {
    specialistType: SpecialistType;
    date: string;
    hour: string;
    source: 'reception' | 'phone';
    paymentMethod: 'bank' | 'cash';
  }
): { nextState: SaveGame; error?: string; message?: string; appointment?: ClinicAppointment } {
  const doctor = CLINIC_DOCTORS[params.specialistType];
  if (!doctor) {
    return { nextState: state, error: 'Wybrany specjalista nie jest dostępny.' };
  }
  if (!params.date || params.date < state.currentDate) {
    return {
      nextState: state,
      error: 'Nie można umówić wizyty na datę wcześniejszą niż dzisiejsza.',
    };
  }
  const hw = getHealthAndWelfareState(state);
  const conflict = hw.appointments.find(
    (a) =>
      a.status === 'scheduled' &&
      a.date === params.date &&
      a.hour === params.hour &&
      a.specialistType === params.specialistType
  );
  if (conflict) {
    return {
      nextState: state,
      error: `Masz już zarezerwowaną wizytę u specjalisty ${doctor.specialistLabel} na ${params.date} o godz. ${params.hour}.`,
    };
  }

  const payRes = deductPlayerMoney(
    state,
    doctor.visitPrice,
    params.paymentMethod,
    `Przychodnia Miejska (${params.source === 'phone' ? 'Online' : 'Recepcja'}): ${doctor.specialistLabel}`,
    'Przychodnia Miejska & Psychiatria',
    'living'
  );
  if (payRes.error) return { nextState: state, error: payRes.error };

  const appointment: ClinicAppointment = {
    id: uid('appt'),
    specialistType: params.specialistType,
    specialistLabel: doctor.specialistLabel,
    doctorName: doctor.doctorName,
    roomLabel: doctor.roomLabel,
    source: params.source,
    date: params.date,
    hour: params.hour,
    price: doctor.visitPrice,
    paid: true,
    status: 'scheduled',
    bookedDate: state.currentDate,
  };

  let next: SaveGame = {
    ...payRes.nextState,
    healthAndWelfare: {
      ...hw,
      appointments: [appointment, ...hw.appointments].slice(0, 40),
    },
  };
  next = pushEvent(
    next,
    `🩺 Umówiono wizytę prywatną (${params.source === 'phone' ? 'telefon' : 'recepcja'}): ${doctor.specialistLabel} (${doctor.doctorName}) na ${params.date} godz. ${params.hour} (-${formatPLN(doctor.visitPrice)}).`
  );

  return {
    nextState: next,
    appointment,
    message: `Potwierdzono rezerwację: ${doctor.specialistLabel} (${doctor.doctorName}), ${params.date} o ${params.hour}.`,
  };
}

export function issueDoctorPrescription(
  hw: HealthAndWelfareState,
  currentDate: string,
  specialistType: SpecialistType,
  medicationId: string,
  clinicalNote: string
): { hw: HealthAndWelfareState; issued: PrescriptionRecord | null } {
  const med = getMedicationById(medicationId);
  if (!med || !med.requiresPrescription) return { hw, issued: null };
  const doc = CLINIC_DOCTORS[specialistType];
  if (!doc.canIssueRx) return { hw, issued: null };

  // Avoid duplicate active prescription for same medication on same day
  const alreadyActive = hw.prescriptions.find(
    (rx) =>
      rx.medicationId === med.id &&
      rx.status === 'active' &&
      rx.refillsRemaining > 0 &&
      rx.expiresDate >= currentDate
  );
  if (alreadyActive) return { hw, issued: alreadyActive };

  const rx: PrescriptionRecord = {
    id: uid('rx'),
    medicationId: med.id,
    medicationName: med.name,
    categoryLabel: med.categoryLabel,
    doctorName: doc.doctorName,
    specialistType,
    issuedDate: currentDate,
    expiresDate: addDaysISO(currentDate, 30),
    refillsRemaining: 2,
    maxRefills: 2,
    status: 'active',
    clinicalNote,
  };

  return {
    hw: {
      ...hw,
      prescriptions: [rx, ...hw.prescriptions].slice(0, 40),
    },
    issued: rx,
  };
}

export function recommendRxMedForCategory(
  specialistType: SpecialistType,
  cat: MedicationCategoryId | undefined
): string | null {
  if (!CLINIC_DOCTORS[specialistType].canIssueRx) return null;
  if (specialistType === 'psychiatrist') {
    if (cat === 'sleep') return 'med_nasen_rx';
    if (cat === 'psychiatric') return 'med_asentra_rx';
    return 'med_escitil_rx';
  }
  if (specialistType === 'gp') {
    switch (cat) {
      case 'painkillers':
        return 'med_nimesil_rx';
      case 'cold_fever':
        return 'med_azitrolek_rx';
      case 'allergy':
        return 'med_rupafin_rx';
      case 'stomach':
        return 'med_controloc_rx';
      case 'eye_drops':
        return 'med_maxitrol_rx';
      case 'sleep':
        return 'med_nasen_rx';
      case 'psychiatric':
        return 'med_asentra_rx';
      default:
        return null;
    }
  }
  return null;
}

export function recordPresetDoctorTurn(
  state: SaveGame,
  params: {
    specialistType: SpecialistType;
    questionId: string;
    optionIndex: number;
    appointmentId?: string | null;
  }
): {
  nextState: SaveGame;
  doctorReply: string;
  issuedRx: PrescriptionRecord | null;
} {
  const hw = getHealthAndWelfareState(state);
  const doc = CLINIC_DOCTORS[params.specialistType];
  const questionSpec = CLINIC_QA_BANK.find((q) => q.id === params.questionId);
  if (!questionSpec) {
    return {
      nextState: state,
      doctorReply: 'Opowiedz proszę szerzej, co dokładnie Ci dolega.',
      issuedRx: null,
    };
  }
  const opt = questionSpec.options[params.optionIndex] ?? questionSpec.options[0];
  const mem = hw.consultationMemories[params.specialistType];

  const isFirstMsgToday =
    mem.lastVisitDate !== state.currentDate ||
    mem.transcript.filter((m) => m.date === state.currentDate).length === 0;

  const memoryCallback =
    isFirstMsgToday && mem.visitsCount > 0 && mem.rememberedTopics.length > 0
      ? `Pamiętam z naszej ostatniej rozmowy (${mem.lastVisitDate || 'poprzedniej wizyty'}), że rozmawialiśmy o: ${mem.rememberedTopics.slice(-2).join(', ')}. `
      : '';

  const doctorQuestionMsg: ConsultationMessage = {
    id: uid('msg_q'),
    role: 'doctor',
    senderName: doc.doctorName,
    text: `${memoryCallback}${questionSpec.question}`,
    date: state.currentDate,
    timeMinutes: state.currentTimeMinutes,
    questionId: questionSpec.id,
  };
  const patientMsg: ConsultationMessage = {
    id: uid('msg_p'),
    role: 'patient',
    senderName: state.playerName,
    text: opt.text,
    date: state.currentDate,
    timeMinutes: state.currentTimeMinutes,
  };

  let rxIssued: PrescriptionRecord | null = null;
  let nextHw = hw;
  let extraRxText = '';

  if (opt.severityWeight >= 2 && doc.canIssueRx && opt.suggestCategory) {
    const rxMedId = recommendRxMedForCategory(params.specialistType, opt.suggestCategory);
    if (rxMedId) {
      const rxRes = issueDoctorPrescription(
        nextHw,
        state.currentDate,
        params.specialistType,
        rxMedId,
        `Wywiad kliniczny: ${questionSpec.topicTag} (${opt.clinicalTag})`
      );
      nextHw = rxRes.hw;
      rxIssued = rxRes.issued;
      if (rxIssued) {
        extraRxText = ` Wystawiłem także e-Receptę na „${rxIssued.medicationName}” (ważna 30 dni, do zrealizowania w Aptece).`;
      }
    }
  } else if (params.specialistType === 'psychologist' && opt.severityWeight >= 3) {
    extraRxText =
      ' Ze względu na nasilenie objawów sugeruję również umówienie konsultacji u naszego psychiatry w gabinecie 103.';
  }

  const fullReply = `${opt.doctorReaction}${extraRxText}`;
  const doctorReplyMsg: ConsultationMessage = {
    id: uid('msg_r'),
    role: 'doctor',
    senderName: doc.doctorName,
    text: fullReply,
    date: state.currentDate,
    timeMinutes: state.currentTimeMinutes,
  };

  const nextTopics = Array.from(new Set([...mem.rememberedTopics, questionSpec.topicTag])).slice(-12);
  const nextSymptoms = Array.from(new Set([...mem.rememberedSymptoms, opt.clinicalTag])).slice(-14);

  const nextAppointments = params.appointmentId
    ? nextHw.appointments.map((a) =>
        a.id === params.appointmentId
          ? {
              ...a,
              status: 'completed' as const,
              summaryNote: `Omówiono: ${nextTopics.slice(-3).join(', ')}`,
            }
          : a
      )
    : nextHw.appointments;

  const updatedMem: ConsultationMemoryRecord = {
    ...mem,
    visitsCount: isFirstMsgToday ? mem.visitsCount + 1 : Math.max(1, mem.visitsCount),
    lastVisitDate: state.currentDate,
    rememberedTopics: nextTopics,
    rememberedSymptoms: nextSymptoms,
    lastSummary: `${questionSpec.topicTag}: ${opt.label}`,
    therapyRecommendation:
      params.specialistType === 'psychologist'
        ? 'Regularna praca nad stresem, higiena snu i otwarta komunikacja.'
        : rxIssued
          ? `Farmakoterapia zgodnie z e-Receptą (${rxIssued.medicationName}) oraz obserwacja objawów.`
          : 'Kontrola samopoczucia, nawodnienie i odpoczynek.',
    followUpSuggested: opt.severityWeight >= 2,
    followUpDaysHint: opt.severityWeight >= 3 ? 5 : 14,
    transcript: [...mem.transcript, doctorQuestionMsg, patientMsg, doctorReplyMsg].slice(-28),
  };

  // Therapeutic calming bonus from talking to psychologist/psychiatrist
  const therapeuticCalm =
    params.specialistType === 'psychologist' ? -5 : params.specialistType === 'psychiatrist' ? -3 : -2;
  const nextStress = clamp(Math.round(state.stress + therapeuticCalm), 0, 100);
  const nextAnxiety = clamp(
    Math.round((state.anxietyLevel || 0) + (params.specialistType !== 'gp' ? -3 : -1)),
    0,
    100
  );

  let next: SaveGame = {
    ...state,
    stress: nextStress,
    anxietyLevel: nextAnxiety,
    healthAndWelfare: {
      ...nextHw,
      appointments: nextAppointments,
      consultationMemories: {
        ...nextHw.consultationMemories,
        [params.specialistType]: updatedMem,
      },
    },
  };

  if (rxIssued) {
    next = pushEvent(
      next,
      `📋 ${doc.doctorName} wystawił e-Receptę: ${rxIssued.medicationName} (ważna do ${rxIssued.expiresDate}).`
    );
  }

  return { nextState: next, doctorReply: fullReply, issuedRx: rxIssued };
}

export function applyAiDoctorResponse(
  state: SaveGame,
  params: {
    specialistType: SpecialistType;
    patientMessage: string;
    doctorReply: string;
    detectedTopics: string[];
    clinicalSummary: string;
    therapyRecommendation: string;
    prescribeMedicationIds: string[];
    recommendFollowUp: boolean;
    appointmentId?: string | null;
  }
): { nextState: SaveGame; issuedPrescriptions: PrescriptionRecord[] } {
  let hw = getHealthAndWelfareState(state);
  const doc = CLINIC_DOCTORS[params.specialistType];
  const mem = hw.consultationMemories[params.specialistType];
  const isFirstToday =
    mem.lastVisitDate !== state.currentDate ||
    mem.transcript.filter((m) => m.date === state.currentDate).length === 0;

  const pMsg: ConsultationMessage = {
    id: uid('msg_ai_p'),
    role: 'patient',
    senderName: state.playerName,
    text: params.patientMessage,
    date: state.currentDate,
    timeMinutes: state.currentTimeMinutes,
  };
  const dMsg: ConsultationMessage = {
    id: uid('msg_ai_d'),
    role: 'doctor',
    senderName: doc.doctorName,
    text: params.doctorReply,
    date: state.currentDate,
    timeMinutes: state.currentTimeMinutes,
  };

  const issuedPrescriptions: PrescriptionRecord[] = [];
  if (doc.canIssueRx) {
    for (const medId of params.prescribeMedicationIds.slice(0, 2)) {
      const res = issueDoctorPrescription(
        hw,
        state.currentDate,
        params.specialistType,
        medId,
        params.clinicalSummary || 'Konsultacja indywidualna w Przychodni'
      );
      hw = res.hw;
      if (res.issued) issuedPrescriptions.push(res.issued);
    }
  }

  const nextTopics = Array.from(
    new Set([...mem.rememberedTopics, ...params.detectedTopics.filter(Boolean)])
  ).slice(-14);

  const nextAppointments = params.appointmentId
    ? hw.appointments.map((a) =>
        a.id === params.appointmentId
          ? {
              ...a,
              status: 'completed' as const,
              summaryNote: params.clinicalSummary || a.summaryNote,
            }
          : a
      )
    : hw.appointments;

  const updatedMem: ConsultationMemoryRecord = {
    ...mem,
    visitsCount: isFirstToday ? mem.visitsCount + 1 : Math.max(1, mem.visitsCount),
    lastVisitDate: state.currentDate,
    rememberedTopics: nextTopics,
    lastSummary: params.clinicalSummary || mem.lastSummary,
    therapyRecommendation: params.therapyRecommendation || mem.therapyRecommendation,
    followUpSuggested: Boolean(params.recommendFollowUp),
    followUpDaysHint: params.recommendFollowUp ? 7 : 14,
    transcript: [...mem.transcript, pMsg, dMsg].slice(-28),
  };

  const calmDelta = params.specialistType === 'psychologist' ? -6 : params.specialistType === 'psychiatrist' ? -4 : -2;
  let next: SaveGame = {
    ...state,
    stress: clamp(Math.round(state.stress + calmDelta), 0, 100),
    anxietyLevel: clamp(Math.round((state.anxietyLevel || 0) + (params.specialistType !== 'gp' ? -4 : -1)), 0, 100),
    healthAndWelfare: {
      ...hw,
      appointments: nextAppointments,
      consultationMemories: {
        ...hw.consultationMemories,
        [params.specialistType]: updatedMem,
      },
    },
  };

  for (const rx of issuedPrescriptions) {
    next = pushEvent(next, `📋 ${doc.doctorName} wystawił e-Receptę: ${rx.medicationName}.`);
  }

  return { nextState: next, issuedPrescriptions };
}

// ============================================================================
// 8. MOPS — POMOC SPOŁECZNA
// ============================================================================

export function isPlayerHomelessForWelfare(state: SaveGame): boolean {
  if (state.adulthoodHousing?.livingStatus) {
    return state.adulthoodHousing.livingStatus === 'homeless';
  }
  return false;
}

export function submitMopsApplication(
  state: SaveGame,
  caseType: MopsCaseType,
  payoutMethod: 'bank' | 'cash' = 'cash'
): { nextState: SaveGame; error?: string; caseRecord: MopsCaseRecord } {
  const hw = getHealthAndWelfareState(state);
  const mops = hw.mops;
  const homeless = isPlayerHomelessForWelfare(state);
  const totalFunds = round2((state.bankBalance ?? state.balance ?? 0) + (state.cashBalance ?? 0));
  const caseNumber = `MOPS/${state.currentDate.slice(0, 4)}/${1000 + mops.casesHistory.length + 1}`;

  let nextMops = { ...mops };
  let nextState = state;
  let record: MopsCaseRecord;

  if (caseType === 'report_homeless') {
    if (!homeless) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Zgłoszenie statusu osoby bezdomnej',
        date: state.currentDate,
        decision: 'Odmowa',
        summary: 'Weryfikacja wykazała, że posiadasz aktualne miejsce zamieszkania (dom rodziców, najem lub własność).',
      };
    } else if (mops.homelessnessRegistered) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Aktualizacja rejestru bezdomności',
        date: state.currentDate,
        decision: 'Zarejestrowano',
        summary: 'Twój status osoby w kryzysie bezdomności jest aktywny w systemie MOPS.',
      };
    } else {
      nextMops.homelessnessRegistered = true;
      nextMops.homelessnessRegisteredDate = state.currentDate;
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Zgłoszenie statusu osoby bezdomnej',
        date: state.currentDate,
        decision: 'Zarejestrowano',
        summary: 'Potwierdzono brak stałego adresu. Otwarto dostęp do skierowań do schroniska oraz świadczeń kryzysowych.',
      };
    }
  } else if (caseType === 'financial_aid') {
    const daysSinceLast = mops.lastFinancialAidDate
      ? diffDaysISO(mops.lastFinancialAidDate, state.currentDate)
      : 999;
    if (daysSinceLast < 14) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Wniosek o zasiłek celowy (pomoc finansowa)',
        date: state.currentDate,
        decision: 'Odmowa',
        summary: `Przekroczono limit wniosków: kolejny zasiłek finansowy przysługuje za ${14 - daysSinceLast} dni.`,
      };
    } else if (!homeless && totalFunds > 800) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Wniosek o zasiłek celowy (pomoc finansowa)',
        date: state.currentDate,
        decision: 'Odmowa',
        summary: `Przekroczono kryterium dochodowo-majątkowe (łączne środki ${formatPLN(totalFunds)} powyżej progu 800 zł dla osób z mieszkaniem).`,
      };
    } else {
      const amount = homeless ? 550 : 350;
      nextMops.lastFinancialAidDate = state.currentDate;
      nextMops.totalFinancialAidReceived = round2(nextMops.totalFinancialAidReceived + amount);
      nextState = grantPlayerMoney(
        nextState,
        amount,
        payoutMethod,
        `MOPS · Zasiłek celowy (${caseNumber})`
      );
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Wniosek o zasiłek celowy (pomoc finansowa)',
        date: state.currentDate,
        decision: 'Przyznano',
        amountGranted: amount,
        summary: `Przyznano i wypłacono wsparcie w wysokości ${formatPLN(amount)} (${payoutMethod === 'bank' ? 'przelew na konto' : 'kasa MOPS'}).`,
      };
    }
  } else if (caseType === 'food_aid') {
    const daysSinceFood = mops.lastFoodAidDate
      ? diffDaysISO(mops.lastFoodAidDate, state.currentDate)
      : 999;
    if (daysSinceFood < 4) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Wniosek o pomoc żywnościową',
        date: state.currentDate,
        decision: 'Odmowa',
        summary: `Limit paczek żywnościowych: kolejną paczkę możesz odebrać za ${4 - daysSinceFood} dni.`,
      };
    } else if (!homeless && totalFunds > 1500) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Wniosek o pomoc żywnościową',
        date: state.currentDate,
        decision: 'Odmowa',
        summary: 'Dochód i posiadane środki przekraczają próg pomocy żywnościowej.',
      };
    } else {
      nextMops.lastFoodAidDate = state.currentDate;
      const curBackpack: BackpackItemStack[] = Array.isArray(nextState.backpack)
        ? nextState.backpack.map((b) => ({ ...b }))
        : [];
      const curCount = curBackpack.reduce((s, b) => s + Math.max(0, b.quantity), 0);
      let addedDesc = '';
      if (curCount + 2 <= 24) {
        for (const itemId of ['water_bottle', 'hot_dog']) {
          const idx = curBackpack.findIndex((b) => b.itemId === itemId);
          if (idx >= 0) curBackpack[idx].quantity += 1;
          else curBackpack.push({ itemId, quantity: 1 });
        }
        nextState = { ...nextState, backpack: curBackpack };
        addedDesc = 'Wydano paczkę żywnościową do Plecaka (woda + ciepły posiłek).';
      } else {
        nextState = {
          ...nextState,
          energy: clamp(nextState.energy + 25, 0, 100),
          stress: clamp(nextState.stress - 5, 0, 100),
        };
        addedDesc = 'Plecak był pełny — posiłek zjedzony na miejscu w punkcie MOPS (+25 Energii).';
      }
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Wniosek o pomoc żywnościową',
        date: state.currentDate,
        decision: 'Przyznano',
        summary: addedDesc,
      };
    }
  } else if (caseType === 'shelter_referral') {
    if (!homeless) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Skierowanie do Schroniska „Przystań”',
        date: state.currentDate,
        decision: 'Odmowa',
        summary: 'Skierowanie do schroniska dla dorosłych przysługuje wyłącznie osobom bezdomnym.',
      };
    } else {
      nextMops.homelessnessRegistered = true;
      nextMops.homelessnessRegisteredDate = nextMops.homelessnessRegisteredDate || state.currentDate;
      nextMops.shelterReferralUntilDate = addDaysISO(state.currentDate, 7);
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Skierowanie do Schroniska „Przystań”',
        date: state.currentDate,
        decision: 'Przyznano',
        summary: `Wydano ważne skierowanie do Schroniska dla Dorosłych (do ${nextMops.shelterReferralUntilDate}) — zwiększa priorytet przydziału łóżka.`,
      };
    }
  } else if (caseType === 'housing_help') {
    const daysSinceHousing = mops.housingHelpLastDate
      ? diffDaysISO(mops.housingHelpLastDate, state.currentDate)
      : 999;
    if (!homeless) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Pomoc w znalezieniu mieszkania',
        date: state.currentDate,
        decision: 'Odmowa',
        summary: 'Program dopłat mieszkaniowych MOPS skierowany jest do osób bezdomnych wychodzących z kryzysu.',
      };
    } else if (daysSinceHousing < 30 && mops.housingBonusAvailable) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Pomoc w znalezieniu mieszkania',
        date: state.currentDate,
        decision: 'Przyznano',
        summary: 'Masz już aktywną promesę dopłaty do kaucji (+600 zł) i wykaz tanich lokali w biurze Domy.pl.',
      };
    } else {
      nextMops.housingHelpLastDate = state.currentDate;
      nextMops.housingBonusAvailable = true;
      nextState = grantPlayerMoney(
        nextState,
        600,
        payoutMethod,
        `MOPS · Jednorazowa dopłata mieszkaniowa (${caseNumber})`
      );
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Pomoc w znalezieniu mieszkania',
        date: state.currentDate,
        decision: 'Przyznano',
        amountGranted: 600,
        summary: 'Przyznano dopłatę 600 zł na start wyjścia z bezdomności oraz wskazano najtańszą ofertę najmu (Stary Blok · ul. Szara 4, 950 zł/mies.).',
      };
    }
  } else {
    // job_help
    const daysSinceJob = mops.jobHelpLastDate
      ? diffDaysISO(mops.jobHelpLastDate, state.currentDate)
      : 999;
    if (daysSinceJob < 7) {
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Pośrednictwo i pomoc w znalezieniu pracy',
        date: state.currentDate,
        decision: 'Odmowa',
        summary: `Kolejne spotkanie z doradcą zawodowym MOPS możliwe za ${7 - daysSinceJob} dni.`,
      };
    } else {
      nextMops.jobHelpLastDate = state.currentDate;
      nextState = {
        ...nextState,
        energy: clamp(nextState.energy + 6, 0, 100),
        stress: clamp(nextState.stress - 5, 0, 100),
        happiness: clamp((nextState.happiness ?? 50) + 4, 0, 100),
      };
      record = {
        id: uid('mops'),
        caseNumber,
        caseType,
        title: 'Pośrednictwo i pomoc w znalezieniu pracy',
        date: state.currentDate,
        decision: 'Przyznano',
        summary: 'Przygotowano CV i skierowano na rekrutację: Żabka, Kurier InPost, Prace dorywcze w mieście (zakładka Praca).',
      };
    }
  }

  nextMops.casesHistory = [record, ...nextMops.casesHistory].slice(0, 50);

  let finalState: SaveGame = {
    ...nextState,
    healthAndWelfare: {
      ...hw,
      mops: nextMops,
    },
  };
  finalState = pushEvent(finalState, `🏛️ MOPS (${caseNumber}): ${record.title} — ${record.decision}.`);

  return { nextState: finalState, caseRecord: record };
}

// ============================================================================
// 9. SCHRONISKO DLA DOROSŁYCH „PRZYSTAŃ”
// ============================================================================

export interface ShelterDailyCapacity {
  totalBeds: number;
  occupiedBeds: number;
  freeBeds: number;
  hasMopsReferral: boolean;
  playerHasBedToday: boolean;
  isFullForPlayer: boolean;
  backupFacilityName: string;
  backupFacilityAddress: string;
}

export function getShelterDailyCapacity(state: SaveGame): ShelterDailyCapacity {
  const hw = getHealthAndWelfareState(state);
  const totalBeds = 24;
  const seed = deterministicSeed(`shelter:${state.currentDate}`);
  // Random-but-deterministic occupancy per day: ~30% of days are completely full (24/24) without MOPS referral!
  const roll = seed % 10;
  let occupied = 17 + (seed % 7); // 17..23
  if (roll >= 7) {
    occupied = totalBeds; // 24/24 full
  }
  const hasMopsReferral =
    Boolean(hw.mops.shelterReferralUntilDate) &&
    (hw.mops.shelterReferralUntilDate as string) >= state.currentDate;

  const playerHasBedToday = hw.shelter.activeBedDate === state.currentDate;
  // Active MOPS referral secures 1 reserve emergency bed unless extreme full lock (10%)
  const reserveUnlocked = hasMopsReferral && seed % 10 !== 9;
  const freeBeds = playerHasBedToday
    ? Math.max(0, totalBeds - Math.min(totalBeds, occupied))
    : Math.max(0, totalBeds - occupied + (reserveUnlocked && occupied === totalBeds ? 1 : 0));

  return {
    totalBeds,
    occupiedBeds: playerHasBedToday ? Math.min(totalBeds, occupied) : occupied,
    freeBeds,
    hasMopsReferral,
    playerHasBedToday,
    isFullForPlayer: !playerHasBedToday && freeBeds <= 0,
    backupFacilityName: 'Ogrzewalnia Miejska św. Brata Alberta (Placówka Zastępcza)',
    backupFacilityAddress: 'ul. Dworcowa 9, Strefa Wschodnia (czynna 19:00–07:00)',
  };
}

export type ShelterActionId =
  | 'request_bed'
  | 'sleep_night'
  | 'hot_meal'
  | 'shower'
  | 'laundry'
  | 'job_housing_advice';

export function performShelterAction(
  state: SaveGame,
  action: ShelterActionId
): { nextState: SaveGame; error?: string; message: string } {
  const hw = getHealthAndWelfareState(state);
  const cap = getShelterDailyCapacity(state);
  const homeless = isPlayerHomelessForWelfare(state);

  if (action === 'request_bed') {
    if (cap.playerHasBedToday) {
      return {
        nextState: state,
        message: 'Masz już przydzielone łóżko w Schronisku „Przystań” na dzisiejszą noc.',
      };
    }
    if (cap.isFullForPlayer) {
      const nextHw: HealthAndWelfareState = {
        ...hw,
        shelter: {
          ...hw.shelter,
          backupFacilitySuggested: `${cap.backupFacilityName} (${cap.backupFacilityAddress})`,
        },
      };
      return {
        nextState: pushEvent(
          { ...state, healthAndWelfare: nextHw },
          `🛏️ Schronisko „Przystań” jest dziś pełne (${cap.occupiedBeds}/${cap.totalBeds}). Wskazano placówkę zastępczą: ${cap.backupFacilityName}.`
        ),
        error: `Wszystkie ${cap.totalBeds} łóżka w Schronisku „Przystań” są dziś zajęte. Pracownik wskazuje placówkę zastępczą: ${cap.backupFacilityName}, ${cap.backupFacilityAddress}. Wskazówka: skierowanie z MOPS daje priorytet na rezerwowe łóżko!`,
        message: '',
      };
    }

    const nextHw: HealthAndWelfareState = {
      ...hw,
      shelter: {
        ...hw.shelter,
        activeBedDate: state.currentDate,
        checkInsCount: hw.shelter.checkInsCount + 1,
        backupFacilitySuggested: null,
      },
    };
    const next = pushEvent(
      { ...state, healthAndWelfare: nextHw },
      `🛏️ Przydzielono łóżko i szafkę w Schronisku „Przystań” na noc ${state.currentDate}.${!homeless ? ' (Przyjęcie interwencyjne)' : ''}`
    );
    return {
      nextState: next,
      message: 'Przydzielono Ci czyste łóżko na dzisiejszą noc oraz dostęp do stołówki, prysznica i pralni.',
    };
  }

  if (action === 'sleep_night') {
    if (!cap.playerHasBedToday) {
      return {
        nextState: state,
        error: 'Najpierw zgłoś się w dyżurce po przydział łóżka na dzisiejszą noc.',
        message: '',
      };
    }
    if (hw.shelter.lastSleptNightDate === state.currentDate) {
      return {
        nextState: state,
        error: 'Dzisiaj już odpocząłeś na łóżku w schronisku.',
        message: '',
      };
    }
    const nextHw: HealthAndWelfareState = {
      ...hw,
      shelter: {
        ...hw.shelter,
        lastSleptNightDate: state.currentDate,
      },
    };
    const next: SaveGame = pushEvent(
      {
        ...state,
        energy: clamp(state.energy + 45, 0, 100),
        restLevel: clamp(Math.round((state.restLevel ?? 70) + 55), 0, 100),
        stress: clamp(state.stress - 14, 0, 100),
        happiness: clamp((state.happiness ?? 40) + 8, 0, 100),
        healthAndWelfare: nextHw,
      },
      '🛌 Przespałeś bezpiecznie noc na łóżku w Schronisku „Przystań” (+55% wypoczęcia, +45 energii).'
    );
    return {
      nextState: next,
      message: 'Przespałeś bezpiecznie noc w Schronisku „Przystań”. Wypoczęcie i energia wzrosły!',
    };
  }

  if (action === 'hot_meal') {
    if (hw.shelter.lastMealDate === state.currentDate) {
      return {
        nextState: state,
        error: 'Dzisiejszy gorący posiłek w stołówce został już wydany. Kolejny jutro.',
        message: '',
      };
    }
    const nextHw: HealthAndWelfareState = {
      ...hw,
      shelter: { ...hw.shelter, lastMealDate: state.currentDate },
    };
    const next = pushEvent(
      {
        ...state,
        energy: clamp(state.energy + 28, 0, 100),
        stress: clamp(state.stress - 6, 0, 100),
        happiness: clamp((state.happiness ?? 40) + 6, 0, 100),
        healthAndWelfare: nextHw,
      },
      '🍲 Zjedzono bezpłatny gorący posiłek w stołówce Schroniska (+28 energii).'
    );
    return {
      nextState: next,
      message: 'Zjadłeś ciepłą zupę i drugie danie w stołówce Schroniska (+28 Energii, -6 Stresu).',
    };
  }

  if (action === 'shower') {
    if (hw.shelter.lastShowerDate === state.currentDate) {
      return {
        nextState: state,
        error: 'Skorzystałeś już dzisiaj z prysznica w Schronisku.',
        message: '',
      };
    }
    const nextHw: HealthAndWelfareState = {
      ...hw,
      shelter: { ...hw.shelter, lastShowerDate: state.currentDate },
    };
    const next = pushEvent(
      {
        ...state,
        restLevel: clamp((state.restLevel ?? 75) + 10, 0, 100),
        stress: clamp(state.stress - 10, 0, 100),
        happiness: clamp((state.happiness ?? 40) + 9, 0, 100),
        healthAndWelfare: nextHw,
      },
      '🚿 Skorzystano z gorącego prysznica i środków czystości w Schronisku (-10 stresu, +9 nastroju).'
    );
    return {
      nextState: next,
      message: 'Gorący prysznic i świeży ręcznik wyraźnie poprawiły Twój nastrój (+9) i obniżyły stres (-10).',
    };
  }

  if (action === 'laundry') {
    if (hw.shelter.lastLaundryDate === state.currentDate) {
      return {
        nextState: state,
        error: 'Pralnia była już używana w dniu dzisiejszym.',
        message: '',
      };
    }
    const nextHw: HealthAndWelfareState = {
      ...hw,
      shelter: { ...hw.shelter, lastLaundryDate: state.currentDate },
    };
    const next = pushEvent(
      {
        ...state,
        stress: clamp(state.stress - 6, 0, 100),
        happiness: clamp((state.happiness ?? 40) + 6, 0, 100),
        healthAndWelfare: nextHw,
      },
      '🧺 Wyprano i wysuszono ubrania w pralni Schroniska (+6 nastroju).'
    );
    return {
      nextState: next,
      message: 'Ubrania wyprane i wysuszone — wyglądasz czysto i schludnie (+6 Nastroju).',
    };
  }

  // job_housing_advice
  return {
    nextState: pushEvent(
      state,
      '🤝 Opiekun w Schronisku przekazał wskazówki dotyczące pracy i dopłaty mieszkaniowej w MOPS.'
    ),
    message:
      'Opiekun radzi: 1) Zarejestruj bezdomność w MOPS po dopłatę 600 zł oraz zasiłek celowy; 2) Podejmij szybkie zlecenia (Żabka, Kurier InPost, Praca); 3) W biurze Domy.pl najtańszy najem to kawalerka przy ul. Szarej 4 (950 zł/mies.).',
  };
}

// ============================================================================
// 10. DAILY SIMULATION TICK (CALLED AT MIDNIGHT / ADVANCE DAYS)
// ============================================================================

export function tickHealthAndWelfareDaily(
  state: SaveGame,
  nextDate: string
): SaveGame {
  const hw = getHealthAndWelfareState(state);

  // Expire prescriptions & missed appointments
  const nextPrescriptions = hw.prescriptions.map((rx) =>
    rx.status === 'active' && rx.expiresDate < nextDate
      ? { ...rx, status: 'expired' as const }
      : rx
  );
  const nextAppointments = hw.appointments.map((appt) =>
    appt.status === 'scheduled' && appt.date < nextDate
      ? { ...appt, status: 'missed' as const }
      : appt
  );

  // Clean expired daily med buffs
  const nextEffects = hw.activeMedicationEffects.filter((e) => e.expiresDate >= nextDate);

  // Realistic symptom dynamics based on player stress, sleep, anxiety, homelessness & season
  let nextSymptoms = [...hw.activeSymptoms];
  const seed = deterministicSeed(`sym:${nextDate}:${Math.round(state.stress)}`);
  const rest = typeof state.restLevel === 'number' ? state.restLevel : 90;
  const anxiety = typeof state.anxietyLevel === 'number' ? state.anxietyLevel : 0;
  const homeless = isPlayerHomelessForWelfare(state);
  const month = Number(nextDate.slice(5, 7)) || 9;

  const ensureSymptom = (id: PlayerSymptomId, severity: number) => {
    const meta = MEDICATION_CATEGORIES.find((c) => c.symptomId === id);
    if (!meta) return;
    const idx = nextSymptoms.findIndex((s) => s.id === id);
    if (idx >= 0) {
      nextSymptoms[idx] = {
        ...nextSymptoms[idx],
        severity: clamp(Math.max(nextSymptoms[idx].severity, severity), 10, 100),
      };
    } else if (nextSymptoms.length < 4) {
      nextSymptoms.push({
        id,
        label: meta.symptomLabel,
        severity: clamp(severity, 15, 95),
        onsetDate: nextDate,
      });
    }
  };

  if (state.stress >= 68 && seed % 3 === 0) {
    ensureSymptom('headache', 55);
  }
  if ((rest < 42 || state.energy < 30) && seed % 3 === 1) {
    ensureSymptom('insomnia', 60);
  }
  if ((anxiety >= 45 || state.stress >= 78) && seed % 4 === 0) {
    ensureSymptom('anxiety_episode', Math.max(45, anxiety));
  }
  if ((homeless || month === 11 || month === 12 || month === 1 || month === 2) && seed % 6 === 0) {
    ensureSymptom('cold_fever', homeless ? 65 : 48);
  }
  if ((month === 4 || month === 5 || month === 6) && seed % 7 === 0) {
    ensureSymptom('allergy', 45);
  }
  if (state.stress >= 60 && seed % 8 === 0) {
    ensureSymptom('stomach_ache', 45);
  }
  if (rest < 50 && seed % 9 === 0) {
    ensureSymptom('eye_strain', 45);
  }

  return {
    ...state,
    healthAndWelfare: {
      ...hw,
      activeSymptoms: nextSymptoms,
      activeMedicationEffects: nextEffects,
      prescriptions: nextPrescriptions,
      appointments: nextAppointments,
      dailyMedicationDoses: {
        date: nextDate,
        counts: {},
        lastUseGameTotalMinutes: hw.dailyMedicationDoses.lastUseGameTotalMinutes,
      },
      dailyPharmacyPurchases: {
        date: nextDate,
        counts: {},
      },
    },
  };
}
