import {
  FriendsRelationId,
  SaveGame,
  SchoolDailyScheduleState,
  SchoolPeerGender,
  SchoolSocialPeer,
  SchoolSocialState,
  SecondarySchoolFocusArea,
  SecondarySchoolProgramSpec,
  SecondarySchoolTrackId,
} from './types';
import { getExactAge } from './catalog';

export const MAX_DAILY_LESSONS = 5;
export const MAX_DAILY_SKIPPED_LESSONS = 1;
export const LESSON_DURATION_MINUTES = 45;

export type SchoolTypeId = 'primary' | 'liceum' | 'technikum' | 'zawodowka_1' | 'zawodowka_2' | 'policealna';

export interface SchoolCatalogSpec {
  id: SchoolTypeId;
  title: string;
  shortTitle: string;
  category: 'primary' | 'secondary' | 'vocational' | 'post_secondary';
  durationYears: number;
  minAge: number;
  description: string;
  qualifications: string;
  admissionRequirements: string;
}

export interface SchoolDiplomaRecord {
  id: string;
  documentNumber: string;
  studentName: string;
  pesel: string;
  schoolName: string;
  trackLabel: string;
  durationYears: number;
  startDate: string;
  endDate: string;
  subjectsGrades: Array<{ subject: string; grade: number; label: string }>;
  gpa: number;
  finalExamScorePct: number;
  finalExamTitle: string;
  educationLevelInfo: string;
  directorSignature: string;
  issuedDate: string;
}

export interface SchoolHistoryRecord {
  schoolId: string;
  schoolName: string;
  trackLabel: string;
  startedDate: string;
  completedDate: string;
  finalGpa: number;
  status: 'completed' | 'failed' | 'in_progress';
  diplomaId?: string;
}

export const SCHOOL_CATALOG: SchoolCatalogSpec[] = [
  {
    id: 'primary',
    title: 'Szkoła Podstawowa im. Bolesława Chrobrego',
    shortTitle: 'Szkoła Podstawowa',
    category: 'primary',
    durationYears: 8,
    minAge: 7,
    description: 'Obowiązkowa 8-letnia szkoła podstawowa kończąca się egzaminem ósmoklasisty.',
    qualifications: 'Wykształcenie podstawowe',
    admissionRequirements: 'Wiek min. 7 lat',
  },
  {
    id: 'liceum',
    title: 'Liceum Ogólnokształcące Nr 1 w Bursztynowie',
    shortTitle: 'Liceum Ogólnokształcące',
    category: 'secondary',
    durationYears: 4,
    minAge: 14,
    description: '4-letnie liceum ogólnokształcące przygotowujące do studiów wyższych oraz egzaminu maturalnego.',
    qualifications: 'Wykształcenie średnie ogólne + Matura',
    admissionRequirements: 'Ukończona szkoła podstawowa (8 klas)',
  },
  {
    id: 'technikum',
    title: 'Technikum Techniczno-Handlowe',
    shortTitle: 'Technikum',
    category: 'secondary',
    durationYears: 5,
    minAge: 14,
    description: '5-letnie technikum łączące maturę z tytułem technika w wybranej dziedzinie zawodowej.',
    qualifications: 'Tytuł Technika + Matura',
    admissionRequirements: 'Ukończona szkoła podstawowa (8 klas)',
  },
  {
    id: 'zawodowka_1',
    title: 'Szkoła Branżowa I stopnia (Zawodówka)',
    shortTitle: 'Szkoła Branżowa I st.',
    category: 'vocational',
    durationYears: 3,
    minAge: 14,
    description: '3-letnia szkoła branżowa z naciskiem na praktykę warsztatową i szybkie wejście na rynek pracy.',
    qualifications: 'Dyplom Zawodowy Czeladnika',
    admissionRequirements: 'Ukończona szkoła podstawowa (8 klas)',
  },
  {
    id: 'zawodowka_2',
    title: 'Szkoła Branżowa II stopnia',
    shortTitle: 'Szkoła Branżowa II st.',
    category: 'vocational',
    durationYears: 2,
    minAge: 17,
    description: '2-letnia uzupełniająca szkoła branżowa dla absolwentów szkoły I stopnia, dająca wykształcenie średnie i maturę.',
    qualifications: 'Wykształcenie średnie branżowe + Matura',
    admissionRequirements: 'Ukończona szkoła branżowa I stopnia',
  },
  {
    id: 'policealna',
    title: 'Szkoła Policealna dla Dorosłych',
    shortTitle: 'Szkoła Policealna',
    category: 'post_secondary',
    durationYears: 2,
    minAge: 18,
    description: '2-letnia szkoła policealna dla osób z wykształceniem średnim, dająca specjalistyczne kwalifikacje zawodowe.',
    qualifications: 'Kwalifikacje zawodowe / Certyfikat',
    admissionRequirements: 'Ukończona szkoła średnia (matura lub liceum)',
  },
];

export function getSchoolAttitudeLabel(attitude = 50): { label: string; color: string; description: string } {
  if (attitude <= 20) {
    return {
      label: 'Bardzo negatywne (Bunt / Niechęć)',
      color: 'text-rose-600 bg-rose-50 border-rose-200',
      description: 'Całkowity brak motywacji do nauki, wysokie ryzyko niezdania roku i wagarów.',
    };
  }
  if (attitude <= 40) {
    return {
      label: 'Negatywne (Słabe zaangażowanie)',
      color: 'text-amber-600 bg-amber-50 border-amber-200',
      description: 'Minimum wysiłku, słabe oceny i częste myśli o rzuceniu szkoły.',
    };
  }
  if (attitude <= 60) {
    return {
      label: 'Neutralne (Przeciętne podejście)',
      color: 'text-slate-700 bg-slate-50 border-slate-200',
      description: 'Uczęszczasz na zajęcia bez większego entuzjazmu, oceny na średnim poziomie.',
    };
  }
  if (attitude <= 80) {
    return {
      label: 'Pozytywne (Rzetelna nauka)',
      color: 'text-blue-600 bg-blue-50 border-blue-200',
      description: 'Regularna nauka, dobre oceny i solidna frekwencja na zajęciach.',
    };
  }
  return {
    label: 'Bardzo pozytywne (Pasja i prymus)',
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    description: 'Wysoka motywacja, celujące oceny i uznanie nauczycieli.',
  };
}

export function generateYearGrades(attitude = 50): Record<string, number> {
  const subjects = [
    'Język polski',
    'Matematyka',
    'Język angielski',
    'Historia',
    'Geografia',
    'Biologia',
    'Chemia',
    'Fizyka',
    'Informatyka',
    'Wychowanie fizyczne',
  ];
  const grades: Record<string, number> = {};
  const baseScore = 2 + (attitude / 100) * 3.5;
  for (const subj of subjects) {
    const jitter = (Math.random() - 0.5) * 1.2;
    const val = Math.max(1, Math.min(6, Math.round(baseScore + jitter)));
    grades[subj] = val;
  }
  return grades;
}

export function calculateGpa(grades: Record<string, number>): number {
  const vals = Object.values(grades);
  if (vals.length === 0) return 3.0;
  const sum = vals.reduce((a, b) => a + b, 0);
  return Math.round((sum / vals.length) * 100) / 100;
}

export function getGradeLabel(grade: number): string {
  switch (grade) {
    case 6: return '6 - Celujący (cel)';
    case 5: return '5 - Bardzo dobry (bdb)';
    case 4: return '4 - Dobry (db)';
    case 3: return '3 - Dostateczny (dst)';
    case 2: return '2 - Dopuszczający (dop)';
    default: return '1 - Niedostateczny (ndst)';
  }
}

export function generateSchoolDiploma(save: SaveGame): SchoolDiplomaRecord {
  const program = getSecondarySchoolProgramById(save.secondarySchoolProgramId);
  const schoolName = program ? program.name : save.secondarySchoolProgramName || 'Szkoła Średnia w Bursztynowie';
  const trackLabel = program ? program.trackLabel : 'Szkoła Średnia';
  const durationYears = save.secondarySchoolDurationYears || program?.durationYears || 4;
  const gradesMap = save.schoolSubjectGrades || generateYearGrades(save.schoolAttitude ?? 50);
  const subjectsGrades = Object.entries(gradesMap).map(([subj, g]) => ({
    subject: subj,
    grade: g,
    label: getGradeLabel(g),
  }));
  const gpa = calculateGpa(gradesMap);
  const finalExamScore = Math.min(100, Math.max(35, Math.round(55 + (save.knowledge || 50) * 0.4 + (Math.random() * 15))));

  return {
    id: `diploma_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    documentNumber: `MEN/DYP/${new Date(save.currentDate).getFullYear()}/${Math.floor(10000 + Math.random() * 90000)}`,
    studentName: save.playerName,
    pesel: save.pesel || '08211412345',
    schoolName,
    trackLabel,
    durationYears,
    startDate: '2026-09-01',
    endDate: save.currentDate,
    subjectsGrades,
    gpa,
    finalExamScorePct: finalExamScore,
    finalExamTitle: trackLabel.includes('Technikum') || trackLabel.includes('Zawodówka') ? 'Egzamin Zawodowy + Matura' : trackLabel.includes('Liceum') ? 'Egzamin Maturalny' : 'Egzamin Ósmoklasisty',
    educationLevelInfo: 'Wykształcenie średnie / zawodowe potwierdzone państwowym świadectwem MEN.',
    directorSignature: 'mgr inż. Henryk Dyrektor',
    issuedDate: save.currentDate,
  };
}

export interface SecondarySchoolTrackMeta {
  id: SecondarySchoolTrackId;
  label: string;
  shortLabel: string;
  durationYears: 3 | 4 | 5;
  badgeText: string;
  description: string;
}

export const SECONDARY_SCHOOL_TRACKS: SecondarySchoolTrackMeta[] = [
  {
    id: 'zawodowka',
    label: 'Szkoła Branżowa I st. (Zawodówka)',
    shortLabel: 'Zawodówka',
    durationYears: 3,
    badgeText: '3 lata · Praktyka i szybki fach',
    description:
      'Najszybsze wejście na rynek pracy z konkretnym zawodem. Dużo zajęć praktycznych i warsztatowych już od 1. klasy.',
  },
  {
    id: 'technikum',
    label: 'Technikum Zawodowe',
    shortLabel: 'Technikum',
    durationYears: 5,
    badgeText: '5 lat · Tytuł Technika + Matura',
    description:
      'Złoty środek łączący solidny zawód techniczny, praktyki branżowe oraz egzamin maturalny z wysokimi bonusami na etacie.',
  },
  {
    id: 'liceum',
    label: 'Liceum Ogólnokształcące',
    shortLabel: 'Liceum',
    durationYears: 4,
    badgeText: '4 lata · Profile rozszerzone + Matura',
    description:
      'Klasyczna droga akademicka z silnym naciskiem na wiedzę ogólną, przygotowanie do matury, finansów i kariery biurowej.',
  },
];

export const SECONDARY_SCHOOL_PROGRAMS: SecondarySchoolProgramSpec[] = [
  {
    id: 'zaw_kucharz',
    track: 'zawodowka',
    trackLabel: 'Zawodówka (3 lata)',
    name: 'Kucharz i sztuka kulinarna',
    shortName: 'Kucharz',
    durationYears: 3,
    subtitle: 'Praktyczna nauka kuchni polskiej i międzynarodowej, praca na profesjonalnym zapleczu restauracji.',
    keySubjects: ['Technologia gastronomiczna', 'Planowanie kart menu', 'Bezpieczeństwo HACCP'],
    knowledgeBonus: 3,
    salaryBonusPct: 6,
    bikBonus: 0,
    focusArea: 'gastro',
    graduationTitle: 'Dyplom Zawodowy · Kucharz',
  },
  {
    id: 'zaw_magazynier',
    track: 'zawodowka',
    trackLabel: 'Zawodówka (3 lata)',
    name: 'Magazynier-logistyk i obsługa spedycji',
    shortName: 'Magazynier-logistyk',
    durationYears: 3,
    subtitle: 'Obsługa centrów paczkowych, wózki widłowe, skanery kodów i planowanie załadunków.',
    keySubjects: ['Gospodarka magazynowa', 'Systemy logistyczne', 'Dokumentacja transportowa'],
    knowledgeBonus: 4,
    salaryBonusPct: 7,
    bikBonus: 5,
    focusArea: 'logistics',
    graduationTitle: 'Dyplom Zawodowy · Magazynier-Logistyk',
  },
  {
    id: 'zaw_slusarz_spawacz',
    track: 'zawodowka',
    trackLabel: 'Zawodówka (3 lata)',
    name: 'Ślusarz-spawacz konstrukcji stalowych',
    shortName: 'Ślusarz-spawacz',
    durationYears: 3,
    subtitle: 'Spawanie MIG/MAG i TIG, czytanie rysunku technicznego i budowa konstrukcji metalowych.',
    keySubjects: ['Techniki spawalnicze', 'Obróbka skrawaniem', 'Rysunek maszynowy'],
    knowledgeBonus: 3,
    salaryBonusPct: 8,
    bikBonus: 0,
    focusArea: 'auto_tech',
    graduationTitle: 'Dyplom Zawodowy · Ślusarz-Spawacz',
  },
  {
    id: 'zaw_sprzedawca',
    track: 'zawodowka',
    trackLabel: 'Zawodówka (3 lata)',
    name: 'Sprzedawca i obsługa klienta',
    shortName: 'Sprzedawca / Handel',
    durationYears: 3,
    subtitle: 'Techniki sprzedaży, obsługa kas fiskalnych, negocjacje handlowe i zarządzanie towarem.',
    keySubjects: ['Ekonomika handlu', 'Obsługa klienta', 'Marketing sklepowy'],
    knowledgeBonus: 4,
    salaryBonusPct: 5,
    bikBonus: 5,
    focusArea: 'trade',
    graduationTitle: 'Dyplom Zawodowy · Sprzedawca',
  },
  {
    id: 'zaw_fryzjer',
    track: 'zawodowka',
    trackLabel: 'Zawodówka (3 lata)',
    name: 'Fryzjer i stylizacja wizerunku',
    shortName: 'Fryzjer-stylista',
    durationYears: 3,
    subtitle: 'Strzyżenie, koloryzacja, prowadzenie własnego stanowiska usługowego i praca z klientem.',
    keySubjects: ['Stylizacja fryzur', 'Kosmetyka i higiena', 'Prowadzenie salonu'],
    knowledgeBonus: 3,
    salaryBonusPct: 5,
    bikBonus: 0,
    focusArea: 'trade',
    graduationTitle: 'Dyplom Zawodowy · Fryzjer',
  },

  // ========================
  // 2. TECHNIKUM (5 LAT)
  // ========================
  {
    id: 'tech_informatyk',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik informatyk',
    shortName: 'Technik informatyk',
    durationYears: 5,
    subtitle: 'Administracja sieciami, sprzęt PC, bazy danych, chmura i aplikacje webowe z maturą.',
    keySubjects: ['Systemy operacyjne i sieci', 'Bazy danych SQL', 'Programowanie i serwis PC'],
    knowledgeBonus: 10,
    salaryBonusPct: 12,
    bikBonus: 20,
    focusArea: 'it',
    graduationTitle: 'Dyplom Technika Informatyka + Matura',
  },
  {
    id: 'tech_programista',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik programista',
    shortName: 'Technik programista',
    durationYears: 5,
    subtitle: 'Tworzenie aplikacji mobilnych, webowych i systemów backendowych — najwyższa premia na rynku IT.',
    keySubjects: ['Algorytmy i struktury danych', 'TypeScript / React / API', 'Inżynieria oprogramowania'],
    knowledgeBonus: 12,
    salaryBonusPct: 14,
    bikBonus: 25,
    focusArea: 'it',
    graduationTitle: 'Dyplom Technika Programisty + Matura',
  },
  {
    id: 'tech_pojazdow',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik pojazdów samochodowych',
    shortName: 'Technik pojazdów sam.',
    durationYears: 5,
    subtitle: 'Zaawansowana diagnostyka komputerowa, wycena szkód, kierowanie serwisem ASO oraz matura.',
    keySubjects: ['Diagnostyka mechatroniczna', 'Zarządzanie serwisem ASO', 'Napędy spalinowe i EV'],
    knowledgeBonus: 8,
    salaryBonusPct: 11,
    bikBonus: 15,
    focusArea: 'auto_tech',
    graduationTitle: 'Dyplom Technika Pojazdów Samochodowych + Matura',
  },
  {
    id: 'tech_mechatronik',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik mechatronik',
    shortName: 'Technik mechatronik',
    durationYears: 5,
    subtitle: 'Połączenie mechaniki, elektroniki, robotyki i sterowników PLC dla nowoczesnego przemysłu.',
    keySubjects: ['Robotyka i pneumatyka', 'Programowanie PLC', 'Układy mechatroniczne'],
    knowledgeBonus: 10,
    salaryBonusPct: 12,
    bikBonus: 15,
    focusArea: 'auto_tech',
    graduationTitle: 'Dyplom Technika Mechatronika + Matura',
  },
  {
    id: 'tech_elektronik',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik elektronik i automatyk',
    shortName: 'Technik elektronik',
    durationYears: 5,
    subtitle: 'Projektowanie płytek PCB, mikrokontrolery, systemy alarmowe i elektronika użytkowa.',
    keySubjects: ['Układy analogowe i cyfrowe', 'Mikrokontrolery', 'Automatyka budynkowa'],
    knowledgeBonus: 9,
    salaryBonusPct: 11,
    bikBonus: 15,
    focusArea: 'it',
    graduationTitle: 'Dyplom Technika Elektronika + Matura',
  },
  {
    id: 'tech_ekonomista',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik ekonomista',
    shortName: 'Technik ekonomista',
    durationYears: 5,
    subtitle: 'Księgowość, podatki, giełda, analiza kredytowa i prowadzenie własnej firmy od podstaw.',
    keySubjects: ['Rachunkowość i finanse', 'Podatki i kadry', 'Analiza rynków kapitałowych'],
    knowledgeBonus: 9,
    salaryBonusPct: 11,
    bikBonus: 30,
    focusArea: 'finance',
    graduationTitle: 'Dyplom Technika Ekonomisty + Matura',
  },
  {
    id: 'tech_logistyk',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik logistyk i transportu',
    shortName: 'Technik logistyk',
    durationYears: 5,
    subtitle: 'Planowanie tras międzynarodowych, zarządzanie flotą ciężarową, spedycja oraz magazyny.',
    keySubjects: ['Spedycja i transport drogowy', 'Zarządzanie łańcuchem dostaw', 'Prawo przewozowe'],
    knowledgeBonus: 8,
    salaryBonusPct: 11,
    bikBonus: 15,
    focusArea: 'logistics',
    graduationTitle: 'Dyplom Technika Logistyka + Matura',
  },
  {
    id: 'tech_budownictwa',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik budownictwa',
    shortName: 'Technik budownictwa',
    durationYears: 5,
    subtitle: 'Kosztorysowanie inwestycji, czytanie projektów architektonicznych i zarządzanie budową.',
    keySubjects: ['Konstrukcje budowlane', 'Kosztorysowanie i CAD', 'Rynek nieruchomości'],
    knowledgeBonus: 8,
    salaryBonusPct: 11,
    bikBonus: 20,
    focusArea: 'construction',
    graduationTitle: 'Dyplom Technika Budownictwa + Matura',
  },
  {
    id: 'tech_grafik',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik grafiki i poligrafii cyfrowej',
    shortName: 'Technik grafiki 3D/2D',
    durationYears: 5,
    subtitle: 'Projektowanie UI/UX, branding marek, rendering 3D i przygotowanie materiałów reklamowych.',
    keySubjects: ['Grafika wektorowa i rastrowa', 'Projektowanie UI/3D', 'Komunikacja wizualna'],
    knowledgeBonus: 8,
    salaryBonusPct: 10,
    bikBonus: 15,
    focusArea: 'it',
    graduationTitle: 'Dyplom Technika Grafiki Cyfrowej + Matura',
  },
  {
    id: 'tech_gastronomia',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik żywienia i usług gastronomicznych',
    shortName: 'Technik gastronomii',
    durationYears: 5,
    subtitle: 'Zarządzanie restauracją, dietetyka, organizacja bankietów i kalkulacja rentowności kuchni.',
    keySubjects: ['Zarządzanie gastronomią', 'Dietetyka i kuchnie świata', 'Kalkulacja cen menu'],
    knowledgeBonus: 7,
    salaryBonusPct: 9,
    bikBonus: 15,
    focusArea: 'gastro',
    graduationTitle: 'Dyplom Technika Żywienia + Matura',
  },
  {
    id: 'tech_hotelarstwo',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik hotelarstwa i turystyki',
    shortName: 'Technik hotelarstwa',
    durationYears: 5,
    subtitle: 'Obsługa gości VIP, zarządzanie obiektami noclegowymi, języki obce i organizacja eventów.',
    keySubjects: ['Obsługa obiektów hotelowych', 'Język biznesowy', 'Turystyka i marketing'],
    knowledgeBonus: 7,
    salaryBonusPct: 9,
    bikBonus: 15,
    focusArea: 'trade',
    graduationTitle: 'Dyplom Technika Hotelarstwa + Matura',
  },
  {
    id: 'tech_reklama',
    track: 'technikum',
    trackLabel: 'Technikum (5 lat)',
    name: 'Technik reklamy i mediów społecznościowych',
    shortName: 'Technik reklamy',
    durationYears: 5,
    subtitle: 'Kampanie w sieci, monetyzacja Instagrama, negocjacje z markami i produkcja wideo.',
    keySubjects: ['Marketing cyfrowy', 'Social media i PR', 'Produkcja treści wideo'],
    knowledgeBonus: 8,
    salaryBonusPct: 10,
    bikBonus: 15,
    focusArea: 'trade',
    graduationTitle: 'Dyplom Technika Reklamy + Matura',
  },

  // ========================
  // 3. LICEUM OGÓLNOKSZTAŁCĄCE (4 LATA)
  // ========================
  {
    id: 'lo_mat_fiz_inf',
    track: 'liceum',
    trackLabel: 'Liceum (4 lata)',
    name: 'Profil matematyczno-fizyczno-informatyczny',
    shortName: 'Mat-Fiz-Inf',
    durationYears: 4,
    subtitle: 'Najmocniejsze przygotowanie ścisłe pod politechnikę, analitykę ilościową, IT i inżynierię.',
    keySubjects: ['Matematyka rozszerzona', 'Fizyka ścisła', 'Algorytmika i informatyka'],
    knowledgeBonus: 12,
    salaryBonusPct: 10,
    bikBonus: 20,
    focusArea: 'it',
    graduationTitle: 'Świadectwo Dojrzałości · Profil Mat-Fiz-Inf',
  },
  {
    id: 'lo_biol_chem',
    track: 'liceum',
    trackLabel: 'Liceum (4 lata)',
    name: 'Profil biologiczno-chemiczny (medyczny)',
    shortName: 'Biol-Chem (Medyczny)',
    durationYears: 4,
    subtitle: 'Klasa z rozszerzoną biologią i chemią dla przyszłych lekarzy, farmaceutów i ratowników.',
    keySubjects: ['Biologia medyczna', 'Chemia organiczna', 'Pierwsza pomoc i fizjologia'],
    knowledgeBonus: 11,
    salaryBonusPct: 9,
    bikBonus: 20,
    focusArea: 'medical',
    graduationTitle: 'Świadectwo Dojrzałości · Profil Biol-Chem',
  },
  {
    id: 'lo_eko_menedzerski',
    track: 'liceum',
    trackLabel: 'Liceum (4 lata)',
    name: 'Profil ekonomiczno-menedżerski',
    shortName: 'Ekonomia i Zarządzanie',
    durationYears: 4,
    subtitle: 'Matematyka, geografia ekonomiczna i WOS z naciskiem na giełdę, bankowość i spółki.',
    keySubjects: ['Matematyka finansowa', 'Makroekonomia i giełda', 'Zarządzanie projektami'],
    knowledgeBonus: 10,
    salaryBonusPct: 10,
    bikBonus: 30,
    focusArea: 'finance',
    graduationTitle: 'Świadectwo Dojrzałości · Profil Ekonomiczny',
  },
  {
    id: 'lo_human_prawny',
    track: 'liceum',
    trackLabel: 'Liceum (4 lata)',
    name: 'Profil humanistyczno-prawniczy',
    shortName: 'Humanistyczno-Prawny',
    durationYears: 4,
    subtitle: 'Historia, WOS, retoryka i podstawy prawa cywilnego oraz karnego dla przyszłych prawników.',
    keySubjects: ['Prawo i ustrój', 'Retoryka i debaty', 'Historia współczesna'],
    knowledgeBonus: 9,
    salaryBonusPct: 8,
    bikBonus: 20,
    focusArea: 'humanities',
    graduationTitle: 'Świadectwo Dojrzałości · Profil Prawniczy',
  },
  {
    id: 'lo_lingwistyczny',
    track: 'liceum',
    trackLabel: 'Liceum (4 lata)',
    name: 'Profil lingwistyczny (dwujęzyczny)',
    shortName: 'Lingwistyczny B2/C1',
    durationYears: 4,
    subtitle: 'Rozszerzony język angielski i niemiecki w biznesie, dyplomacji oraz pracy międzynarodowej.',
    keySubjects: ['Business English C1', 'Drugi język obcy', 'Komunikacja międzykulturowa'],
    knowledgeBonus: 10,
    salaryBonusPct: 10,
    bikBonus: 20,
    focusArea: 'humanities',
    graduationTitle: 'Świadectwo Dojrzałości · Profil Dwujęzyczny',
  },
  {
    id: 'lo_psych_spoleczny',
    track: 'liceum',
    trackLabel: 'Liceum (4 lata)',
    name: 'Profil psychologiczno-społeczny',
    shortName: 'Psychologiczny',
    durationYears: 4,
    subtitle: 'Psychologia stresu, relacje międzyludzkie, biologia oraz komunikacja bez przemocy.',
    keySubjects: ['Podstawy psychologii', 'Socjologia i relacje', 'Radzenie sobie ze stresem'],
    knowledgeBonus: 9,
    salaryBonusPct: 8,
    bikBonus: 15,
    focusArea: 'medical',
    graduationTitle: 'Świadectwo Dojrzałości · Profil Psychologiczny',
  },
  {
    id: 'lo_artystyczny',
    track: 'liceum',
    trackLabel: 'Liceum (4 lata)',
    name: 'Profil artystyczno-medialny',
    shortName: 'Artystyczno-Medialny',
    durationYears: 4,
    subtitle: 'Kultura, fotografia, film, dziennikarstwo i tworzenie nowoczesnych marek osobistych.',
    keySubjects: ['Media i dziennikarstwo', 'Historia sztuki i design', 'Warsztaty kreatywne'],
    knowledgeBonus: 8,
    salaryBonusPct: 7,
    bikBonus: 10,
    focusArea: 'humanities',
    graduationTitle: 'Świadectwo Dojrzałości · Profil Artystyczny',
  },
  {
    id: 'lo_sportowy',
    track: 'liceum',
    trackLabel: 'Liceum (4 lata)',
    name: 'Profil sportowo-obronny (mundurowy)',
    shortName: 'Sportowo-Obronny',
    durationYears: 4,
    subtitle: 'Wysoka kondycja fizyczna, dyscyplina, przygotowanie pod służby mundurowe i kulturę fizyczną.',
    keySubjects: ['Trening kondycyjny', 'Taktyka i samoobrona', 'Fizjologia wysiłku'],
    knowledgeBonus: 7,
    salaryBonusPct: 8,
    bikBonus: 15,
    focusArea: 'sport',
    graduationTitle: 'Świadectwo Dojrzałości · Profil Mundurowy',
  },
];

export function getSecondarySchoolProgramById(
  programId?: string | null
): SecondarySchoolProgramSpec | null {
  if (!programId) return null;
  return SECONDARY_SCHOOL_PROGRAMS.find((p) => p.id === programId) ?? null;
}

export function getSecondaryProgramsByTrack(track: SecondarySchoolTrackId): SecondarySchoolProgramSpec[] {
  return SECONDARY_SCHOOL_PROGRAMS.filter((p) => p.track === track);
}

export type SchoolRoomId =
  | 'hallway'
  | 'room_101'
  | 'room_102'
  | 'room_103'
  | 'room_104'
  | 'room_105'
  | 'secretariat';

export interface SchoolRoomInfo {
  id: SchoolRoomId;
  code: string;
  name: string;
  subject: string;
  teacherName: string;
  floorLabel: string;
  accentHex: string;
  boardTitle: string;
  description: string;
}

export interface SchoolLessonSlot {
  id: string;
  periodNumber: number; // 1..5
  startTimeLabel: string;
  endTimeLabel: string;
  durationMinutes: number; // 45
  roomId: Exclude<SchoolRoomId, 'hallway' | 'secretariat'>;
  roomLabel: string;
  subject: string;
  teacherName: string;
  topic: string;
  boardLines: string[];
  difficulty: 'podstawowy' | 'rozszerzony';
}

export interface SchoolClassmate {
  id: 'kuba' | 'zuzia' | 'mikolaj' | 'karolina';
  name: string;
  nickname: string;
  role: string;
  roomId: SchoolRoomId;
  shirtHex: string;
  hairHex: string;
  skinHex: string;
  bio: string;
}

export const SCHOOL_ROOMS: SchoolRoomInfo[] = [
  {
    id: 'hallway',
    code: 'HOL',
    name: 'Korytarz Główny i Szafki',
    subject: 'Przerwa między lekcjami',
    teacherName: 'Dyżur nauczycielski',
    floorLabel: 'Parter · Centrum',
    accentHex: '#0284c7',
    boardTitle: 'OGŁOSZENIA SZKOLNE',
    description: 'Szeroki korytarz z rzędem niebieskich szafek, ławkami na przerwy i tablicą planu zajęć.',
  },
  {
    id: 'room_101',
    code: '101',
    name: 'Sala 101 · Matematyka',
    subject: 'Matematyka',
    teacherName: 'mgr Marek Kowalczyk',
    floorLabel: 'Parter · Skrzydło Zachodnie',
    accentHex: '#2563eb',
    boardTitle: 'MATEMATYKA · FUNKCJE I PROCENT SKŁADANY',
    description: 'Klasyczna pracownia matematyczna z wielką zieloną tablicą i rzędami podwójnych ławek.',
  },
  {
    id: 'room_102',
    code: '102',
    name: 'Sala 102 · Język Polski',
    subject: 'Język Polski',
    teacherName: 'mgr Anna Zielińska',
    floorLabel: 'Parter · Skrzydło Zachodnie',
    accentHex: '#dc2626',
    boardTitle: 'JĘZYK POLSKI · ARGUMENTACJA I LITERATURA',
    description: 'Jasna sala humanistyczna z portretami pisarzy, regałem lektur i katedrą wykładową.',
  },
  {
    id: 'room_103',
    code: '103',
    name: 'Sala 103 · Informatyka & Finanse',
    subject: 'Informatyka i Finanse',
    teacherName: 'inż. Piotr Nowakowski',
    floorLabel: 'Piętro I · Skrzydło Centralne',
    accentHex: '#059669',
    boardTitle: 'INFORMATYKA · ALGORYTMY I ARKUSZE FINANSOWE',
    description: 'Nowoczesna pracownia komputerowa z ekranem projekcyjnym i stanowiskami dual-monitor.',
  },
  {
    id: 'room_104',
    code: '104',
    name: 'Sala 104 · Język Angielski',
    subject: 'Język Angielski',
    teacherName: 'mgr Karolina Adamska',
    floorLabel: 'Piętro I · Skrzydło Wschodnie',
    accentHex: '#7c3aed',
    boardTitle: 'ENGLISH · BUSINESS CONVERSATION B2/C1',
    description: 'Pracownia językowa ze słuchawkami audio, mapą świata i tablicą słówek biznesowych.',
  },
  {
    id: 'room_105',
    code: '105',
    name: 'Sala 105 · Przedsiębiorczość',
    subject: 'Podstawy Przedsiębiorczości',
    teacherName: 'dr Tomasz Wójcik',
    floorLabel: 'Piętro I · Skrzydło Wschodnie',
    accentHex: '#d97706',
    boardTitle: 'BIZNES · PODATKI, BIK I ZARZĄDZANIE KAPITAŁEM',
    description: 'Sala wykładowa z wykresami giełdowymi i symulacjami budżetu osobistego oraz spółek.',
  },
  {
    id: 'secretariat',
    code: 'SEK',
    name: 'Sekretariat Szkoły (18+)',
    subject: 'Sprawy uczniowskie i zapisy',
    teacherName: 'Pani Barbara (Sekretariat)',
    floorLabel: 'Parter · Przy wejściu głównym',
    accentHex: '#475569',
    boardTitle: 'SEKRETARIAT · KONTYNUACJA NAUKI PO 18-TCE',
    description: 'Zapisy na kontynuację szkoły dla pełnoletnich (18+), legitymacje uczniowskie i zaświadczenia.',
  },
];

export const SCHOOL_CLASSMATES: SchoolClassmate[] = [
  {
    id: 'kuba',
    name: 'Kuba Wiśniewski',
    nickname: 'Bystry',
    role: 'Kolega z ławki · Informatyka',
    roomId: 'hallway',
    shirtHex: '#2563eb',
    hairHex: '#292524',
    skinHex: '#f1c27d',
    bio: 'Zawsze ma gotowe notatki z matematyki i informatyki, uwielbia pogadać na przerwie przy szafkach.',
  },
  {
    id: 'zuzia',
    name: 'Zuzia Mazur',
    nickname: 'Przewodnicząca',
    role: 'Przewodnicząca klasy · Języki',
    roomId: 'room_102',
    shirtHex: '#db2777',
    hairHex: '#713f12',
    skinHex: '#fde0c2',
    bio: 'Ogarnia wszystkie terminy sprawdzianów, zna nauczycieli i chętnie podpowie przed odpowiedzią ustną.',
  },
  {
    id: 'mikolaj',
    name: 'Mikołaj Dąbrowski',
    nickname: 'Miki',
    role: 'Pasjonat motoryzacji · Parking',
    roomId: 'room_103',
    shirtHex: '#16a34a',
    hairHex: '#1e293b',
    skinHex: '#e8be94',
    bio: 'Na każdej przerwie wygląda przez okno na szkolny parking i zna moc każdego auta w mieście.',
  },
  {
    id: 'karolina',
    name: 'Karolina Sikora',
    nickname: 'Karo',
    role: 'Koło Ekonomiczne · Biznes',
    roomId: 'room_105',
    shirtHex: '#9333ea',
    hairHex: '#451a03',
    skinHex: '#f5cfa0',
    bio: 'Śledzi giełdę i biznes, szanuje każdego kto ogarnia finanse i nadal rozwija się w szkole po 18-tce.',
  },
];

const LESSON_TIME_SLOTS: Array<{ start: string; end: string }> = [
  { start: '08:00', end: '08:45' },
  { start: '08:55', end: '09:40' },
  { start: '09:50', end: '10:35' },
  { start: '10:50', end: '11:35' },
  { start: '11:45', end: '12:30' },
];

interface SubjectTemplate {
  roomId: Exclude<SchoolRoomId, 'hallway' | 'secretariat'>;
  roomLabel: string;
  subject: string;
  teacherName: string;
  difficulty: 'podstawowy' | 'rozszerzony';
  topics: Array<{ topic: string; boardLines: string[] }>;
}

const SUBJECT_POOL: SubjectTemplate[] = [
  {
    roomId: 'room_101',
    roomLabel: 'Sala 101',
    subject: 'Matematyka',
    teacherName: 'mgr Marek Kowalczyk',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Procent składany i kapitalizacja odsetek',
        boardLines: ['K_n = K_0 · (1 + r / m)^(m · n)', 'Zad. 1: Oblicz zysk po 5 latach przy 6% r/r', 'Uwaga: inflacja zmniejsza realną stopę zwrotu'],
      },
      {
        topic: 'Funkcja kwadratowa i optymalizacja zysku',
        boardLines: ['f(x) = ax² + bx + c,  p = -b / (2a)', 'Punkt maksimum marży dla ceny jednostkowej x', 'Δ = b² - 4ac → miejsca zerowe (próg rentowności)'],
      },
      {
        topic: 'Rachunek prawdopodobieństwa i ryzyko',
        boardLines: ['P(A) = |A| / |Ω|,  E(X) = Σ x_i · p_i', 'Wartość oczekiwana inwestycji vs. zmienność', 'Prawo wielkich liczb w analizie rynków'],
      },
    ],
  },
  {
    roomId: 'room_102',
    roomLabel: 'Sala 102',
    subject: 'Język Polski',
    teacherName: 'mgr Anna Zielińska',
    difficulty: 'podstawowy',
    topics: [
      {
        topic: 'Sztuka retoryki, negocjacji i argumentacji',
        boardLines: ['Teza → Argument merytoryczny → Przykład → Wniosek', 'Jak unikać manipulacji językowych w umowach', 'Ćwiczenie: krótkie wystąpienie przed klasą'],
      },
      {
        topic: 'Motyw ambicji i awansu społecznego w literaturze',
        boardLines: ['„Lalka” B. Prusa — Wokulski między biznesem a ideałem', 'Praca u podstaw i przedsiębiorczość XIX wieku', 'Analiza fragmentu i dyskusja grupowa'],
      },
      {
        topic: 'Pisma oficjalne, umowy i korespondencja',
        boardLines: ['Struktura oficjalnego wniosku i odwołania', 'Jasny styl formalny bez błędów rzeczowych', 'Redagowanie pisma urzędowego krok po kroku'],
      },
    ],
  },
  {
    roomId: 'room_103',
    roomLabel: 'Sala 103',
    subject: 'Informatyka i Finanse',
    teacherName: 'inż. Piotr Nowakowski',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Analiza danych w arkuszu i automatyzacja budżetu',
        boardLines: ['=SUMA.JEŻELI(), =WYSZUKAJ.PIONOWO(), tabele przestawne', 'Modelowanie przepływów pieniężnych (Cashflow)', 'Bezpieczeństwo haseł, 2FA i ochrona danych'],
      },
      {
        topic: 'Podstawy programowania i algorytmów decyzyjnych',
        boardLines: ['Złożoność O(n log n) — sortowanie i filtrowanie ofert', 'Struktury danych: listy, słowniki, kolejki zdarzeń', 'Ćwiczenie praktyczne przy stanowiskach PC'],
      },
      {
        topic: 'Cyberbezpieczeństwo i ochrona prywatności w sieci',
        boardLines: ['Phishing, OSINT i cyfrowy ślad w mediach', 'Szyfrowanie HTTPS / TLS i weryfikacja certyfikatów', 'Bezpieczne korzystanie z bankowości elektronicznej'],
      },
    ],
  },
  {
    roomId: 'room_104',
    roomLabel: 'Sala 104',
    subject: 'Język Angielski',
    teacherName: 'mgr Karolina Adamska',
    difficulty: 'podstawowy',
    topics: [
      {
        topic: 'Business English — rozmowa kwalifikacyjna i negocjacje',
        boardLines: ['Key phrases: salary expectations, career growth', 'Roleplay: interview with an international manager', 'Conditionals II & III in business scenarios'],
      },
      {
        topic: 'Automotive & Tech Vocabulary in Practice',
        boardLines: ['Powertrain, torque, depreciation, full service history', 'Listening comprehension: European car market', 'Speaking pair work: comparing specs & value'],
      },
      {
        topic: 'Travel, Real Estate & Everyday Fluency (B2)',
        boardLines: ['Lease agreement, deposit, utilities, neighborhood', 'Idioms: break the bank, play it safe, worth every penny', 'Short dialogue practice with a partner'],
      },
    ],
  },
  {
    roomId: 'room_105',
    roomLabel: 'Sala 105',
    subject: 'Podstawy Przedsiębiorczości',
    teacherName: 'dr Tomasz Wójcik',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Zdolność kredytowa, RRSO i scoring BIK',
        boardLines: ['RRSO uwzględnia oprocentowanie + prowizje + ubezpieczenie', 'Terminowa spłata rat buduje historię w BIK (do 850 pkt)', 'Pułapka chwilówek i spirala zadłużenia'],
      },
      {
        topic: 'Rynek kapitałowy, ETF-y i dywersyfikacja portfela',
        boardLines: ['Akcje vs. Obligacje vs. Fundusze indeksowe ETF', 'Zasada poduszki finansowej (3–6 miesięcy kosztów życia)', 'Psychologia inwestora: FOMO i paniczna sprzedaż'],
      },
      {
        topic: 'Zakładanie działalności gospodarczej i podatki',
        boardLines: ['JDG vs. Sp. z o.o. — skala podatkowa, liniowy, ryczałt', 'Przychód - Koszty uzyskania = Dochód do opodatkowania', 'Faktura VAT, ZUS i legalne źródła majątku'],
      },
    ],
  },
];

const FOCUS_SPECIAL_SUBJECTS: Record<SecondarySchoolFocusArea, SubjectTemplate> = {
  auto_tech: {
    roomId: 'room_103',
    roomLabel: 'Pracownia Moto-Tech',
    subject: 'Diagnostyka i Mechanika Pojazdów',
    teacherName: 'mgr inż. Krzysztof Majewski',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Diagnostyka silników benzynowych, diesla i układów wtrysku',
        boardLines: ['Odczyt kodów usterek OBD-II i korekty wtryskiwaczy', 'Ciśnienie sprężania oraz geometria rozrządu', 'Praktyczny przegląd przed badaniem technicznym'],
      },
      {
        topic: 'Układy hamulcowe, zawieszenie i bezpieczeństwo jazdy',
        boardLines: ['ABS / ESP, zużycie klocków i tarcz wentylowanych', 'Geometria kół: zbieżność i kąt pochylenia', 'Wycena kosztów naprawy po kolizji'],
      },
    ],
  },
  it: {
    roomId: 'room_103',
    roomLabel: 'Sala 103 · Lab IT',
    subject: 'Programowanie i Systemy IT',
    teacherName: 'inż. Piotr Nowakowski',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Architektura aplikacji webowych i bazy danych SQL',
        boardLines: ['SELECT * FROM oferty WHERE cena <= budżet ORDER BY rocznik DESC;', 'Indeksy, relacje 1:N i walidacja danych wejściowych', 'Wdrażanie bezpiecznego API REST'],
      },
      {
        topic: 'Sieci komputerowe, chmura i cyberbezpieczeństwo',
        boardLines: ['TCP/IP, maski podsieci, DNS i certyfikaty TLS', 'Obrona przed atakami phishing i wyciekiem haseł', 'Konfiguracja zapory sieciowej i kopii zapasowych'],
      },
    ],
  },
  finance: {
    roomId: 'room_105',
    roomLabel: 'Sala 105 · Finanse',
    subject: 'Rachunkowość, Giełda i Biznes',
    teacherName: 'dr Tomasz Wójcik',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Analiza sprawozdań finansowych i wycena spółek',
        boardLines: ['Bilans: Aktywa = Pasywa · EBITDA i marża netto', 'Wskaźniki C/Z (P/E) oraz stopa dywidendy', 'Budowanie długoterminowego portfela bez emocji'],
      },
      {
        topic: 'Optymalizacja podatkowa, leasing i kredyt inwestycyjny',
        boardLines: ['Koszty uzyskania przychodu vs. tarcza podatkowa', 'Porównanie RRSO kredytu i leasingu operacyjnego', 'Scoring BIK jako dźwignia taniego finansowania'],
      },
    ],
  },
  trade: {
    roomId: 'room_105',
    roomLabel: 'Sala 105 · Handel',
    subject: 'Marketing, Sprzedaż i Obsługa Klienta',
    teacherName: 'mgr Alicja Kamińska',
    difficulty: 'podstawowy',
    topics: [
      {
        topic: 'Psychologia sprzedaży i negocjacje cenowe',
        boardLines: ['Technika win-win i budowanie wartości produktu', 'Marża vs. narzut handlowy w praktyce', 'Obsługa reklamacji i budowanie lojalności'],
      },
    ],
  },
  gastro: {
    roomId: 'room_104',
    roomLabel: 'Pracownia Gastronomiczna',
    subject: 'Technologia Gastronomii i Zarządzanie Kuchnią',
    teacherName: 'mistrz kuchni Paweł Zieliński',
    difficulty: 'podstawowy',
    topics: [
      {
        topic: 'Kalkulacja food-costu, HACCP i organizacja serwisu',
        boardLines: ['Food-cost idealny: 26%–32% ceny dania w karcie', 'Zasady przechowywania produktów i ciąg chłodniczy', 'Planowanie wydawki na pełnej sali gości'],
      },
    ],
  },
  medical: {
    roomId: 'room_102',
    roomLabel: 'Pracownia Biol-Chem',
    subject: 'Biologia Medyczna i Chemia Organiczna',
    teacherName: 'dr hab. Monika Jaworska',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Fizjologia człowieka, układ nerwowy i wpływ stresu',
        boardLines: ['Kortyzol, dopamina i higiena snu w pracy układu nerwowego', 'Metabolizm wątroby i detoksykacja organizmu', 'Pierwsza pomoc przedmedyczna w nagłych zdarzeniach'],
      },
    ],
  },
  humanities: {
    roomId: 'room_102',
    roomLabel: 'Sala 102 · Humanistyka',
    subject: 'Prawo, Retoryka i Komunikacja',
    teacherName: 'mgr Anna Zielińska',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Prawo cywilne, umowy i sztuka argumentacji',
        boardLines: ['Zdolność do czynności prawnych po 18. roku życia', 'Jak czytać drobny druk w umowach najmu i pożyczki', 'Debata oksfordzka i wystąpienia publiczne'],
      },
    ],
  },
  sport: {
    roomId: 'room_101',
    roomLabel: 'Hala & Sala 101',
    subject: 'Trening Kondycyjny i Bezpieczeństwo',
    teacherName: 'trener Michał Lewandowski',
    difficulty: 'podstawowy',
    topics: [
      {
        topic: 'Budowanie wytrzymałości, regeneracja i pierwsza pomoc',
        boardLines: ['Strefy tętna, trening siłowy i profilaktyka kontuzji', 'Dyscyplina i opanowanie stresu w sytuacjach kryzysowych', 'Znaczenie nawodnienia i snu dla wyników'],
      },
    ],
  },
  logistics: {
    roomId: 'room_105',
    roomLabel: 'Pracownia Logistyczna',
    subject: 'Logistyka, Spedycja i Transport',
    teacherName: 'mgr inż. Rafał Szymański',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Optymalizacja łańcucha dostaw, ADR i czas pracy kierowcy',
        boardLines: ['List przewozowy CMR, ładowność DMC i planowanie tras', 'Magazyn wysokiego składowania i kompletacja paczek', 'Rozliczanie frachtu i kosztów paliwa na km'],
      },
    ],
  },
  construction: {
    roomId: 'room_101',
    roomLabel: 'Pracownia Budowlana',
    subject: 'Technologia Budowlana i Kosztorysowanie',
    teacherName: 'inż. Grzegorz Wróbel',
    difficulty: 'rozszerzony',
    topics: [
      {
        topic: 'Czytanie rzutów budowlanych, instalacje i wyceny remontów',
        boardLines: ['Obliczanie metrażu, materiałów i robocizny', 'Normy bezpieczeństwa instalacji elektrycznych i budowlanych', 'Ocena stanu technicznego mieszkania przed zakupem'],
      },
    ],
  },
};

function hashDateString(dateIso: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateIso.length; i += 1) {
    h ^= dateIso.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates up to 5 daily 45-minute lessons deterministically for the given date
 * and optionally adapts subjects to the player's chosen secondary school program.
 */
export function getDailySchoolSchedule(
  dateIso: string,
  programId?: string | null
): SchoolLessonSlot[] {
  const seed = hashDateString(dateIso || '2026-09-01');
  const program = getSecondarySchoolProgramById(programId);
  const specialSubject = program ? FOCUS_SPECIAL_SUBJECTS[program.focusArea] : null;
  const orderIndices = [0, 1, 2, 3, 4];
  const shift = seed % orderIndices.length;
  const rotated = [...orderIndices.slice(shift), ...orderIndices.slice(0, shift)];

  return rotated.slice(0, MAX_DAILY_LESSONS).map((subjIdx, idx) => {
    const useSpecial = Boolean(specialSubject && idx === 2);
    const subj = useSpecial && specialSubject ? specialSubject : SUBJECT_POOL[subjIdx];
    const topicIdx = (seed + idx * 7) % subj.topics.length;
    const topicEntry = subj.topics[topicIdx];
    const timeSlot = LESSON_TIME_SLOTS[idx];
    return {
      id: `lesson_${idx + 1}_${subj.roomId}${useSpecial ? '_spec' : ''}`,
      periodNumber: idx + 1,
      startTimeLabel: timeSlot.start,
      endTimeLabel: timeSlot.end,
      durationMinutes: LESSON_DURATION_MINUTES,
      roomId: subj.roomId,
      roomLabel: subj.roomLabel,
      subject: subj.subject,
      teacherName: subj.teacherName,
      topic: topicEntry.topic,
      boardLines: topicEntry.boardLines,
      difficulty: subj.difficulty,
    };
  });
}

export function getNormalizedSchoolSchedule(state: SaveGame): SchoolDailyScheduleState {
  const cur = state.schoolSchedule;
  const today = state.currentDate || '2026-09-01';
  const totalCompleted =
    typeof cur?.totalLessonsCompleted === 'number' && Number.isFinite(cur.totalLessonsCompleted)
      ? Math.max(0, Math.floor(cur.totalLessonsCompleted))
      : 0;
  const continuingAfter18 = Boolean(cur?.continuingAfter18);

  if (!cur || cur.date !== today) {
    return {
      date: today,
      completedLessonIds: [],
      skippedLessonIds: [],
      friendTalkedIds: [],
      borrowedNotesBonus: false,
      totalLessonsCompleted: totalCompleted,
      continuingAfter18,
    };
  }

  return {
    date: today,
    completedLessonIds: Array.isArray(cur.completedLessonIds)
      ? Array.from(new Set(cur.completedLessonIds.filter((id): id is string => typeof id === 'string'))).slice(0, MAX_DAILY_LESSONS)
      : [],
    skippedLessonIds: Array.isArray(cur.skippedLessonIds)
      ? Array.from(new Set(cur.skippedLessonIds.filter((id): id is string => typeof id === 'string'))).slice(0, MAX_DAILY_SKIPPED_LESSONS)
      : [],
    friendTalkedIds: Array.isArray(cur.friendTalkedIds)
      ? Array.from(new Set(cur.friendTalkedIds.filter((id): id is string => typeof id === 'string')))
      : [],
    borrowedNotesBonus: Boolean(cur.borrowedNotesBonus),
    totalLessonsCompleted: totalCompleted,
    continuingAfter18,
  };
}

export function getClassmateDialogue(
  mate: SchoolClassmate,
  friendsRelation: FriendsRelationId | undefined,
  action: 'greeting' | 'chat' | 'notes' | 'car_flex',
  topCarLabel?: string | null,
  topCarHp?: number
): string {
  const rel = friendsRelation || 'wspierajacy';
  if (action === 'notes') {
    if (rel === 'brak') {
      return `${mate.name.split(' ')[0]} podaje Ci kserówkę z lekkim dystansem: „Masz, tylko oddaj po lekcji. Powinno pomóc przy odpowiedzi.”`;
    }
    if (rel === 'zazdrosni') {
      return `${mate.name.split(' ')[0]} rzuca z przekąsem: „O proszę, sam geniusz potrzebuje notatek? Bierz, ale nie mów, że nie pomagam.”`;
    }
    if (rel === 'pelni_podziwu') {
      return `${mate.name.split(' ')[0]} uśmiecha się szeroko: „Jasne, bierz mój cały zeszyt! Z Twoim ogarnięciem zgarniesz dzisiaj piątkę z plusem.”`;
    }
    return `${mate.name.split(' ')[0]} podaje Ci schludne notatki: „Proszę, tu masz najważniejsze wzory i punkty — na najbliższej lekcji na pewno się przydadzą!”`;
  }

  if (action === 'car_flex') {
    if (!topCarLabel) {
      return `${mate.name.split(' ')[0]} zerka przez okno na parking: „Jak kupisz własną furę i podjedziesz pod szkołę, od razu robimy rundę po Alei Parkowej!”`;
    }
    const isFast = (topCarHp || 0) >= 280;
    if (rel === 'zazdrosni') {
      return isFast
        ? `${mate.name.split(' ')[0]} krzywi się patrząc na ${topCarLabel}: „Fajne auto, choć pewnie na kredyt albo od rodziców… no dobra, brzmi nieźle.”`
        : `${mate.name.split(' ')[0]} wzrusza ramionami: „Widziałem Twoje ${topCarLabel} na parkingu. Zwykła fura, bez przesady.”`;
    }
    if (rel === 'pelni_podziwu') {
      return isFast
        ? `${mate.name.split(' ')[0]} aż gwiżdże z zachwytu: „Stary, pół szkoły robiło zdjęcia Twojemu ${topCarLabel} na parkingu! Szacun totalny!”`
        : `${mate.name.split(' ')[0]} klepie Cię po ramieniu: „Super fura! ${topCarLabel} świetnie się prezentuje na szkolnym parkingu!”`;
    }
    if (rel === 'brak') {
      return `${mate.name.split(' ')[0]} rzuca okiem na parking: „To Twoje ${topCarLabel}? Całkiem zadbane auto.”`;
    }
    return isFast
      ? `${mate.name.split(' ')[0]} uśmiecha się: „Twoje ${topCarLabel} robi robotę na szkolnym parkingu — po lekcjach musimy obejrzeć je z bliska!”`
      : `${mate.name.split(' ')[0]} kiwa głową z uznaniem: „Widziałem Twoje ${topCarLabel} pod szkołą, fajnie mieć własny transport na zajęcia!”`;
  }

  if (action === 'chat') {
    if (rel === 'zazdrosni') {
      return `${mate.name.split(' ')[0]} mierzy Cię wzrokiem: „Widzę, że znowu błyszczysz. Ciekawe, jak pójdzie Ci na kolejnej 45-minutowej lekcji.”`;
    }
    if (rel === 'pelni_podziwu') {
      return `${mate.name.split(' ')[0]} słucha z podziwem: „Serio, imponuje mi, jak ogarniasz i naukę, i własne sprawy na mieście. Trzymaj tak dalej!”`;
    }
    if (rel === 'brak') {
      return `${mate.name.split(' ')[0]} wymienia z Tobą parę uprzejmych zdań o planie lekcji. „Dobrze mieć chwilę spokoju przed dzwonkiem.”`;
    }
    return `${mate.name.split(' ')[0]} śmieje się na przerwie: „Dobrze, że wpadłeś na zajęcia! Dziś jest 5 lekcji, jak chcesz jedną możesz odpuścić, ale resztę ogarniemy razem.”`;
  }

  // greeting
  if (rel === 'zazdrosni') {
    return `„O, w końcu przyszedłeś. Zobaczymy czy na lekcji też jesteś taki cwany.”`;
  }
  if (rel === 'pelni_podziwu') {
    return `„Siemano! Dobrze Cię widzieć w szkole — cała klasa pytała kiedy wpadniesz!”`;
  }
  if (rel === 'brak') {
    return `„Cześć. Zaraz dzwonek na kolejną lekcję.”`;
  }
  return `„Hej! Jak tam dzisiaj? Wpadaj na przerwę pogadać albo pożycz notatki przed lekcją.”`;
}

export function progressSchoolYear(save: SaveGame): { nextState: SaveGame; message: string; graduated?: boolean; error?: string } {
  if (!save.inSchool) {
    return { nextState: save, message: '', error: 'Nie jesteś obecnie uczniem żadnej szkoły.' };
  }

  const isPrimary = save.schoolTypeId === 'primary';
  const program = getSecondarySchoolProgramById(save.secondarySchoolProgramId);
  const targetDurationYears = isPrimary
    ? 8
    : save.secondarySchoolDurationYears || program?.durationYears || 4;
  const currentYear = save.schoolYear || (isPrimary ? 4 : 1);
  const attitude = save.schoolAttitude ?? 50;

  const yearGrades = generateYearGrades(attitude);
  const gpa = calculateGpa(yearGrades);

  if (gpa < 2.0 && attitude < 20) {
    return {
      nextState: {
        ...save,
        schoolSubjectGrades: yearGrades,
      },
      message: '',
      error: `Nie zdałeś klasy ${currentYear} z powodu zbyt niskiej średniej (${gpa.toFixed(2)}) i negatywnego nastawienia! Popraw nastawienie i podejdź do egzaminu poprawkowego.`,
    };
  }

  const nextYear = currentYear + 1;
  const isGraduating = nextYear > targetDurationYears;

  let next: SaveGame = {
    ...save,
    schoolYear: isGraduating ? targetDurationYears : nextYear,
    schoolAttendanceDaysLeftInYear: 3,
    schoolSubjectGrades: yearGrades,
    grades: Math.round(((save.grades || 3.0) * 0.7 + gpa * 0.3) * 100) / 100,
  };

  if (isGraduating && isPrimary) {
    const historyRecord: SchoolHistoryRecord = {
      schoolId: 'primary',
      schoolName: 'Szkoła Podstawowa im. Bolesława Chrobrego',
      trackLabel: 'Szkoła Podstawowa (8 klas)',
      startedDate: save.currentDate,
      completedDate: save.currentDate,
      finalGpa: gpa,
      status: 'completed',
    };
    next = {
      ...next,
      inSchool: false,
      schoolYear: 0,
      schoolTypeId: undefined,
      hasCompletedPrimarySchool: true,
      schoolEnrollmentPending: true,
      schoolRecruitmentFirstPromptDone: false,
      schoolAttendanceDaysLeftInYear: 0,
      schoolHistory: [historyRecord, ...(next.schoolHistory || [])],
    };
    return {
      nextState: next,
      message: `🎓 Ukończyłeś 8. klasę Szkoły Podstawowej ze średnią ${gpa.toFixed(2)}! Możesz teraz wybrać szkołę średnią (Liceum, Technikum lub Zawodówkę).`,
      graduated: true,
    };
  }

  if (isGraduating) {
    const diploma = generateSchoolDiploma(next);
    const historyRecord: SchoolHistoryRecord = {
      schoolId: program?.id || 'secondary_school',
      schoolName: diploma.schoolName,
      trackLabel: diploma.trackLabel,
      startedDate: '2026-09-01',
      completedDate: save.currentDate,
      finalGpa: gpa,
      status: 'completed',
      diplomaId: diploma.id,
    };

    next = {
      ...next,
      inSchool: false,
      graduatedHighSchool: true,
      schoolDiplomas: [diploma, ...(next.schoolDiplomas || [])],
      schoolHistory: [historyRecord, ...(next.schoolHistory || [])],
    };

    return {
      nextState: next,
      message: `🎉 GRATULACJE! Ukończyłeś szkołę (${diploma.schoolName}) z ogólną średnią ocen ${gpa.toFixed(2)}! Oficjalny dyplom został wygenerowany i zapisany w aplikacji Dokumenty.`,
      graduated: true,
    };
  }

  return {
    nextState: next,
    message: `📈 Pomyślnie ukończyłeś rok szkolny ${currentYear} / ${targetDurationYears} ze średnią ocen ${gpa.toFixed(2)}. Rozpoczynasz klasę ${nextYear}!`,
  };
}

// ============================================================================
// SCHOOL SOCIALIZING: MEETING FRIENDS (KOLEŻANKI / KOLEDZY) & DATING (ZWIĄZEK)
// ============================================================================

const SCHOOL_GIRL_FIRST_NAMES = [
  'Zosia', 'Maja', 'Oliwia', 'Hania', 'Julia', 'Lena', 'Amelia', 'Natalia',
  'Alicja', 'Wiktoria', 'Pola', 'Nadia', 'Iga', 'Milena', 'Gabriela', 'Klara',
];

const SCHOOL_BOY_FIRST_NAMES = [
  'Kacper', 'Szymon', 'Filip', 'Antek', 'Wojtek', 'Janek', 'Oskar', 'Tymon',
  'Marcel', 'Wiktor', 'Igor', 'Nikodem', 'Bartek', 'Dawid', 'Mateusz', 'Leon',
];

const SCHOOL_PEER_SURNAMES = [
  'Kowalczyk', 'Nowak', 'Wiśniewska', 'Wójcik', 'Kamińska', 'Lewandowski',
  'Zielińska', 'Szymański', 'Woźniak', 'Dąbrowski', 'Kozłowska', 'Jankowski',
  'Mazur', 'Kwiatkowska', 'Krawczyk', 'Kaczmarek', 'Grabowska', 'Zając',
  'Pawłowski', 'Król', 'Wieczorek', 'Wróbel', 'Dudek', 'Sikora',
];

const SCHOOL_PEER_PERSONALITIES = [
  'Wesoła i rozmowna dusza towarzystwa',
  'Spokojny(a) i pomocny(a) na sprawdzianach',
  'Kreatywna osoba z tysiącem pomysłów',
  'Energiczny(a), uwielbia ruch i boisko szkolne',
  'Bystry(a) z matmy i gier logicznych',
  'Otwarty(a), zawsze ma dobre żarty na przerwie',
];

const SCHOOL_PEER_HOBBIES_PRIMARY = [
  'jazda na rowerze i rolkach',
  'rysowanie komiksów i szkicownik',
  'piłka nożna na orliku',
  'gry wideo i składanie zestawów',
  'słuchanie muzyki i taniec',
  'skatepark i hulajnoga wyczynowa',
];

const SCHOOL_PEER_HOBBIES_TEEN = [
  'fotografia miejska i social media',
  'siłownia, bieganie i sporty drużynowe',
  'motoryzacja i nocne przejażdżki',
  'muzyka, koncerty i gitara',
  'programowanie i nowe technologie',
  'moda, kawiarnie i spotkania na mieście',
];

const PEER_SHIRT_COLORS = ['#2563eb', '#db2777', '#059669', '#7c3aed', '#ea580c', '#0284c7', '#be123c'];
const PEER_HAIR_COLORS = ['#292524', '#713f12', '#d97706', '#1e293b', '#451a03', '#92400e'];
const PEER_AVATAR_COLORS = ['#0ea5e9', '#ec4899', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444'];

export function getNormalizedSchoolSocial(state: SaveGame): SchoolSocialState {
  const raw = state.schoolSocial;
  if (!raw || typeof raw !== 'object') {
    return { peers: [], activePartnerId: null };
  }
  const peers = Array.isArray(raw.peers) ? raw.peers : [];
  const activePartnerId =
    raw.activePartnerId && peers.some((p) => p.id === raw.activePartnerId && p.relation === 'dating')
      ? raw.activePartnerId
      : null;
  return {
    peers,
    activePartnerId,
    lastMeetDate: raw.lastMeetDate,
  };
}

export function generateNewSchoolPeer(
  state: SaveGame,
  preferredGender?: SchoolPeerGender
): SchoolSocialPeer {
  const existing = getNormalizedSchoolSocial(state).peers;
  const usedNames = new Set(existing.map((p) => p.name.toLowerCase()));
  const gender: SchoolPeerGender = preferredGender ?? (Math.random() < 0.5 ? 'female' : 'male');
  const firstPool = gender === 'female' ? SCHOOL_GIRL_FIRST_NAMES : SCHOOL_BOY_FIRST_NAMES;

  const playerAge = getExactAge(state.birthDate, state.currentDate).years;
  const isPrimary = state.schoolTypeId === 'primary' || playerAge < 14;
  const minPeerAge = isPrimary ? 9 : 14;
  const maxPeerAge = isPrimary ? 14 : Math.max(18, playerAge + 1);
  const peerAge = Math.max(
    minPeerAge,
    Math.min(maxPeerAge, playerAge + (Math.random() < 0.6 ? 0 : Math.random() < 0.5 ? 1 : -1))
  );

  let fullName = '';
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const first = firstPool[Math.floor(Math.random() * firstPool.length)];
    let sur = SCHOOL_PEER_SURNAMES[Math.floor(Math.random() * SCHOOL_PEER_SURNAMES.length)];
    if (gender === 'male' && (sur.endsWith('ska') || sur.endsWith('cka'))) {
      sur = `${sur.slice(0, -1)}i`;
    } else if (gender === 'female' && (sur.endsWith('ski') || sur.endsWith('cki'))) {
      sur = `${sur.slice(0, -1)}a`;
    }
    const candidate = `${first} ${sur}`;
    if (!usedNames.has(candidate.toLowerCase())) {
      fullName = candidate;
      break;
    }
  }
  if (!fullName) {
    const first = firstPool[Math.floor(Math.random() * firstPool.length)];
    fullName = `${first} #${existing.length + 1}`;
  }

  const classGrade = isPrimary
    ? Math.max(4, Math.min(8, state.schoolYear || Math.max(4, peerAge - 6)))
    : Math.max(1, Math.min(5, state.schoolYear || 1));
  const letter = ['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)];
  const classLabel = isPrimary ? `Klasa ${classGrade}${letter} (SP)` : `Klasa ${classGrade}${letter}`;
  const hobbies = isPrimary ? SCHOOL_PEER_HOBBIES_PRIMARY : SCHOOL_PEER_HOBBIES_TEEN;

  return {
    id: `peer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: fullName,
    gender,
    age: peerAge,
    classLabel,
    personality: SCHOOL_PEER_PERSONALITIES[Math.floor(Math.random() * SCHOOL_PEER_PERSONALITIES.length)],
    hobby: hobbies[Math.floor(Math.random() * hobbies.length)],
    avatarColorHex: PEER_AVATAR_COLORS[Math.floor(Math.random() * PEER_AVATAR_COLORS.length)],
    hairColorHex: PEER_HAIR_COLORS[Math.floor(Math.random() * PEER_HAIR_COLORS.length)],
    shirtColorHex: PEER_SHIRT_COLORS[Math.floor(Math.random() * PEER_SHIRT_COLORS.length)],
    relation: 'acquaintance',
    closeness: 24 + Math.floor(Math.random() * 14),
    romance: 8 + Math.floor(Math.random() * 12),
    metDate: state.currentDate,
    datesCount: 0,
  };
}

export function getSchoolPeerDialogue(
  peer: SchoolSocialPeer,
  action: 'chat' | 'hangout' | 'notes' | 'flirt' | 'ask_relationship' | 'date_school' | 'breakup',
  isPrimary: boolean
): string {
  const first = peer.name.split(' ')[0];
  const isGirl = peer.gender === 'female';
  if (action === 'notes') {
    return `${first} podaje Ci zeszyt na przerwie: „Masz, przepisałem(am) wszystko dokładnie — na lekcji będzie jak znalazł!”`;
  }
  if (action === 'hangout') {
    return isPrimary
      ? `${first} śmieje się i rzuca plecak pod ścianę: „Chodź na boisko przed następną lekcją, pogramy i pogadamy o ${peer.hobby}!”`
      : `${first} opiera się o szafkę z uśmiechem: „Super się z Tobą gada — po lekcjach musimy wyskoczyć na miasto!”`;
  }
  if (action === 'flirt') {
    if (peer.romance >= 55) {
      return isGirl
        ? `${first} uśmiecha się zarumieniona: „Zawsze wiesz, co powiedzieć, żeby poprawić mi humor…”`
        : `${first} patrzy na Ciebie z wyraźnym uśmiechem: „Fajnie, że zawsze znajdujesz dla mnie czas na przerwie.”`;
    }
    return isGirl
      ? `${first} śmieje się lekko speszona: „Ojej, dzięki! Miło to słyszeć akurat od Ciebie.”`
      : `${first} uśmiecha się szeroko: „Dzięki! Od razu lepszy dzień w tej szkole.”`;
  }
  if (action === 'ask_relationship') {
    if (peer.relation === 'dating') {
      return `${first} łapie Cię za rękę: „Przecież już jesteśmy razem!”`;
    }
    return isPrimary
      ? `${first} uśmiecha się szeroko i kiwa głową: „Tak! Chcę z Tobą chodzić — od dziś jesteśmy ${isGirl ? 'parą' : 'razem'}!”`
      : `${first} przytula Cię na szkolnym korytarzu: „Jasne, że chcę być Twoją ${isGirl ? 'dziewczyną' : 'chłopakiem'}!”`;
  }
  if (action === 'date_school') {
    return isPrimary
      ? `Spędzacie razem świetny czas po lekcjach — spacer przez park, lody i wspólne śmiechy. ${first}: „To było super popołudnie!”`
      : `Po szkole idziecie razem na długi spacer i do kawiarni. ${first}: „Z Tobą każda chwila ucieka zdecydowanie za szybko.”`;
  }
  if (action === 'breakup') {
    return `${first} spogląda ze smutkiem: „Rozumiem… lepiej zostańmy po prostu znajomymi ze szkoły.”`;
  }
  return `${first} macha do Ciebie z ławki: „Hej! Co tam? Zaraz dzwonek, ale zdążymy jeszcze chwilę pogadać.”`;
}

