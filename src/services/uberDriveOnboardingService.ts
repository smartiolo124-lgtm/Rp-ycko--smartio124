import {
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

// ============================================================================
// Validation Constants (Synchronized verbatim with firebase-blueprint.json & firestore.rules)
// ============================================================================
export const UID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^(\+48\s?)?[0-9\s-]{9,15}$/;
export const PLATE_REGEX = /^[A-Z0-9\s-]{4,16}$/;
export const NIP_DIGITS_REGEX = /^[0-9]{10}$/;

export const ALLOWED_DOCUMENT_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
] as const;

export type AllowedDocumentMime = (typeof ALLOWED_DOCUMENT_MIMES)[number];

export const MAX_UPLOAD_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_PREVIEW_DATA_URL_LENGTH = 80000; // < 85,000 limit in firestore.rules

export type CooperationType = 'jdg' | 'fleet_partner';
export type ApplicationStatus = 'pending_review' | 'action_required' | 'approved';
export type DocumentVerificationStatus = 'pending' | 'approved' | 'needs_fix';

export type DriverDocumentKey =
  | 'profile_photo'
  | 'driving_license_front'
  | 'driving_license_back'
  | 'criminal_record_krk'
  | 'medical_psych_exam'
  | 'registration_taxi_oc';

export interface DriverDocumentSpec {
  key: DriverDocumentKey;
  title: string;
  subtitle: string;
  accept: string;
  allowedMimes: readonly AllowedDocumentMime[];
  gameArchiveFileName: string;
  gameArchiveMime: AllowedDocumentMime;
  gameArchiveSizeBytes: number;
}

export const DRIVER_DOCUMENT_SPECS: readonly DriverDocumentSpec[] = [
  {
    key: 'profile_photo',
    title: 'Zdjęcie profilowe kierowcy',
    subtitle: 'Wyraźne zdjęcie twarzy na jasnym tle (JPG lub PNG)',
    accept: '.jpg,.jpeg,.png,image/jpeg,image/png',
    allowedMimes: ['image/jpeg', 'image/png'],
    gameArchiveFileName: 'zdjecie_profilowe_kierowcy.jpg',
    gameArchiveMime: 'image/jpeg',
    gameArchiveSizeBytes: 248320,
  },
  {
    key: 'driving_license_front',
    title: 'Prawo jazdy kat. B — przód',
    subtitle: 'Czytelny skan lub zdjęcie przedniej strony dokumentu',
    accept: '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png',
    allowedMimes: ALLOWED_DOCUMENT_MIMES,
    gameArchiveFileName: 'prawo_jazdy_kat_B_przod.jpg',
    gameArchiveMime: 'image/jpeg',
    gameArchiveSizeBytes: 412890,
  },
  {
    key: 'driving_license_back',
    title: 'Prawo jazdy kat. B — tył',
    subtitle: 'Tylna strona z tabelą kategorii i datą ważności',
    accept: '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png',
    allowedMimes: ALLOWED_DOCUMENT_MIMES,
    gameArchiveFileName: 'prawo_jazdy_kat_B_tyl.jpg',
    gameArchiveMime: 'image/jpeg',
    gameArchiveSizeBytes: 398120,
  },
  {
    key: 'criminal_record_krk',
    title: 'Zaświadczenie o niekaralności (KRK)',
    subtitle: 'Aktualne zaświadczenie z Krajowego Rejestru Karnego (do 30 dni)',
    accept: '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png',
    allowedMimes: ALLOWED_DOCUMENT_MIMES,
    gameArchiveFileName: 'zaswiadczenie_KRK_niekaralnosc.pdf',
    gameArchiveMime: 'application/pdf',
    gameArchiveSizeBytes: 184640,
  },
  {
    key: 'medical_psych_exam',
    title: 'Badania lekarskie i psychologiczne',
    subtitle: 'Orzeczenie lekarskie i psychologiczne kierowcy TAXI',
    accept: '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png',
    allowedMimes: ALLOWED_DOCUMENT_MIMES,
    gameArchiveFileName: 'orzeczenie_lekarskie_psychotest.pdf',
    gameArchiveMime: 'application/pdf',
    gameArchiveSizeBytes: 312900,
  },
  {
    key: 'registration_taxi_oc',
    title: 'Dowód rejestracyjny z pieczątką TAXI oraz OC',
    subtitle: 'Dowód pojazdu z adnotacją TAXI i potwierdzenie ważnej polisy OC',
    accept: '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png',
    allowedMimes: ALLOWED_DOCUMENT_MIMES,
    gameArchiveFileName: 'dowod_rejestracyjny_TAXI_OC.pdf',
    gameArchiveMime: 'application/pdf',
    gameArchiveSizeBytes: 526410,
  },
];

export const POLISH_DRIVER_CITIES = [
  'Warszawa',
  'Nowe Miasto Bursztynowe',
  'Kraków',
  'Wrocław',
  'Gdańsk',
  'Poznań',
  'Katowice',
  'Toruń',
  'Łódź',
  'Szczecin',
] as const;

export const FLEET_PARTNER_SUGGESTIONS = [
  { code: 'MB-FLOTA-24', name: 'MobiFleet Partner Polska' },
  { code: 'DRIVE-PRO-PL', name: 'DrivePro Rozliczenia TAXI' },
  { code: 'BURSZTYN-CAB', name: 'BursztynCab Partner Flotowy' },
] as const;

export interface DriverDocumentDraft {
  docKey: DriverDocumentKey;
  fileName: string;
  mimeType: AllowedDocumentMime;
  fileSizeBytes: number;
  sourceKind: 'upload' | 'game_archive';
  previewDataUrl: string;
}

export interface DriverApplicationFormInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  city: string;
  cooperationType: CooperationType;
  partnerCode: string;
  nip: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: string;
  vehiclePlate: string;
  vehicleColor: string;
  acceptedTerms: boolean;
  acceptedRodo: boolean;
}

export interface DriverApplicationRecord {
  uid: string;
  applicationNumber: string;
  status: ApplicationStatus;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  cooperationType: CooperationType;
  partnerCode: string;
  nip: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  vehiclePlate: string;
  vehicleColor: string;
  acceptedTerms: boolean;
  acceptedRodo: boolean;
  reviewNote: string;
  estimatedReviewWindow: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DriverDocumentRecord {
  uid: string;
  docKey: DriverDocumentKey;
  fileName: string;
  mimeType: AllowedDocumentMime;
  fileSizeBytes: number;
  sourceKind: 'upload' | 'game_archive';
  previewDataUrl: string;
  status: DocumentVerificationStatus;
  rejectionReason: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

// ============================================================================
// File Validation & Lightweight Thumbnail Compression
// ============================================================================
export function formatFileSizePL(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function normalizeMimeType(file: File): AllowedDocumentMime | null {
  const raw = file.type.toLowerCase();
  if (raw === 'application/pdf') return 'application/pdf';
  if (raw === 'image/jpeg' || raw === 'image/jpg') return 'image/jpeg';
  if (raw === 'image/png') return 'image/png';
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.png')) return 'image/png';
  return null;
}

async function createCompressedImageThumbnail(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve('');
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        resolve('');
        return;
      }
      const img = new Image();
      img.onerror = () => resolve('');
      img.onload = () => {
        try {
          const maxDim = 220;
          const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * ratio));
          const h = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve('');
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.62);
          resolve(dataUrl.length <= MAX_PREVIEW_DATA_URL_LENGTH ? dataUrl : '');
        } catch {
          resolve('');
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export async function processUploadedDriverFile(
  file: File,
  spec: DriverDocumentSpec
): Promise<{ draft?: DriverDocumentDraft; error?: string }> {
  const mime = normalizeMimeType(file);
  if (!mime || !spec.allowedMimes.includes(mime)) {
    return {
      error:
        spec.key === 'profile_photo'
          ? 'Zdjęcie profilowe musi być w formacie JPG lub PNG.'
          : 'Dozwolone formaty pliku to PDF, JPG lub PNG.',
    };
  }
  if (file.size < 1 || file.size > MAX_UPLOAD_FILE_BYTES) {
    return {
      error: 'Rozmiar pliku musi mieścić się w przedziale od 1 B do 15 MB.',
    };
  }

  const safeName = file.name.trim().slice(0, 160) || spec.gameArchiveFileName;
  const previewDataUrl =
    mime === 'image/jpeg' || mime === 'image/png'
      ? await createCompressedImageThumbnail(file)
      : '';

  return {
    draft: {
      docKey: spec.key,
      fileName: safeName,
      mimeType: mime,
      fileSizeBytes: Math.max(1, Math.min(MAX_UPLOAD_FILE_BYTES, Math.round(file.size))),
      sourceKind: 'upload',
      previewDataUrl,
    },
  };
}

export function createGameArchiveDocumentDraft(spec: DriverDocumentSpec): DriverDocumentDraft {
  return {
    docKey: spec.key,
    fileName: spec.gameArchiveFileName,
    mimeType: spec.gameArchiveMime,
    fileSizeBytes: spec.gameArchiveSizeBytes,
    sourceKind: 'game_archive',
    previewDataUrl: '',
  };
}

// ============================================================================
// Step-by-Step Form Validation (Polish messages, synced with blueprint)
// ============================================================================
export type StepValidationErrors = Record<string, string>;

export function validateStep1Personal(form: DriverApplicationFormInput): StepValidationErrors {
  const errors: StepValidationErrors = {};
  const first = form.firstName.trim();
  const last = form.lastName.trim();
  const email = form.email.trim();
  const phone = form.phone.trim();
  const city = form.city.trim();

  if (first.length < 2 || first.length > 60) {
    errors.firstName = 'Podaj imię (od 2 do 60 znaków).';
  }
  if (last.length < 2 || last.length > 60) {
    errors.lastName = 'Podaj nazwisko (od 2 do 60 znaków).';
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    errors.email = 'Wpisz poprawny adres e-mail (np. jan.kowalski@poczta.pl).';
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (!PHONE_REGEX.test(phone) || (phoneDigits.length !== 9 && phoneDigits.length !== 11)) {
    errors.phone = 'Podaj polski numer telefonu (9 cyfr lub +48 XXX XXX XXX).';
  }
  if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
    errors.password = 'Hasło musi mieć min. 8 znaków, w tym co najmniej 1 literę i 1 cyfrę.';
  }
  if (city.length < 2 || city.length > 60) {
    errors.city = 'Wybierz lub wpisz miasto, w którym chcesz jeździć.';
  }
  return errors;
}

export function validateStep2Cooperation(form: DriverApplicationFormInput): StepValidationErrors {
  const errors: StepValidationErrors = {};
  if (form.cooperationType === 'fleet_partner') {
    const code = form.partnerCode.trim();
    if (code.length < 2 || code.length > 80) {
      errors.partnerCode = 'Podaj kod lub nazwę partnera flotowego (min. 2 znaki).';
    }
  } else {
    const nipClean = form.nip.replace(/[\s-]/g, '');
    if (nipClean.length > 0 && !NIP_DIGITS_REGEX.test(nipClean)) {
      errors.nip = 'NIP powinien składać się z dokładnie 10 cyfr (lub zostaw pole puste).';
    }
  }
  return errors;
}

export function validateStep3Vehicle(form: DriverApplicationFormInput): StepValidationErrors {
  const errors: StepValidationErrors = {};
  const make = form.vehicleMake.trim();
  const model = form.vehicleModel.trim();
  const yearNum = Number.parseInt(form.vehicleYear.trim(), 10);
  const plate = form.vehiclePlate.trim().toUpperCase();
  const color = form.vehicleColor.trim();

  if (make.length < 2 || make.length > 50) {
    errors.vehicleMake = 'Podaj markę samochodu (np. Toyota, Skoda).';
  }
  if (model.length < 1 || model.length > 60) {
    errors.vehicleModel = 'Podaj model pojazdu (np. Corolla Hybrid).';
  }
  if (!Number.isInteger(yearNum) || yearNum < 2005 || yearNum > 2030) {
    errors.vehicleYear = 'Podaj poprawny rok produkcji (2005–2030).';
  }
  if (!PLATE_REGEX.test(plate)) {
    errors.vehiclePlate = 'Podaj poprawny numer rejestracyjny (np. WA 4821K).';
  }
  if (color.length < 2 || color.length > 40) {
    errors.vehicleColor = 'Podaj kolor nadwozia pojazdu.';
  }
  return errors;
}

export function validateStep4Documents(
  docs: Partial<Record<DriverDocumentKey, DriverDocumentDraft>>
): StepValidationErrors {
  const errors: StepValidationErrors = {};
  for (const spec of DRIVER_DOCUMENT_SPECS) {
    if (!docs[spec.key]) {
      errors[spec.key] = `Wymagany załącznik: ${spec.title}.`;
    }
  }
  return errors;
}

export function validateStep5Consents(form: DriverApplicationFormInput): StepValidationErrors {
  const errors: StepValidationErrors = {};
  if (!form.acceptedTerms) {
    errors.acceptedTerms = 'Zaakceptuj Regulamin świadczenia usług Uber Drive.';
  }
  if (!form.acceptedRodo) {
    errors.acceptedRodo = 'Zaakceptuj klauzulę informacyjną RODO.';
  }
  return errors;
}

// ============================================================================
// Firebase Auth & Local Fallback Helpers
// ============================================================================
export function isVerifiedCloudUser(user: User | null | undefined): boolean {
  return Boolean(user && user.emailVerified);
}

export async function signInDriverWithGoogle(): Promise<User> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
      throw new Error('popup-closed-by-user');
    }
    if (msg.includes('popup-blocked')) {
      throw new Error('Przeglądarka zablokowała okno logowania Google. Zapisz zgłoszenie lokalnie lub odblokuj wyskakujące okna.');
    }
    if (msg.includes('network-request-failed') || msg.includes('network')) {
      throw new Error('Brak połączenia z siecią. Możesz kontynuować rejestrację w trybie lokalnym.');
    }
    throw err;
  }
}

export async function signOutDriver(): Promise<void> {
  await signOut(auth);
}

const LOCAL_ONBOARDING_KEY_PREFIX = 'uber_drive_onboarding_v1_';

interface LocalDriverOnboardingBundle {
  application: DriverApplicationRecord | null;
  documents: Partial<Record<DriverDocumentKey, DriverDocumentRecord>>;
}

function getLocalStorageKey(profileKey: string): string {
  const safeKey = (profileKey || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${LOCAL_ONBOARDING_KEY_PREFIX}${safeKey}`;
}

export function loadLocalDriverOnboarding(profileKey: string): LocalDriverOnboardingBundle {
  try {
    const raw = localStorage.getItem(getLocalStorageKey(profileKey));
    if (!raw) return { application: null, documents: {} };
    const parsed = JSON.parse(raw) as LocalDriverOnboardingBundle;
    return {
      application: parsed?.application || null,
      documents: parsed?.documents || {},
    };
  } catch {
    return { application: null, documents: {} };
  }
}

function saveLocalDriverOnboarding(profileKey: string, bundle: LocalDriverOnboardingBundle): void {
  try {
    localStorage.setItem(getLocalStorageKey(profileKey), JSON.stringify(bundle));
  } catch {
    // ignore storage quota errors
  }
}

export function submitDriverApplicationLocal(
  profileKey: string,
  form: DriverApplicationFormInput,
  docs: Partial<Record<DriverDocumentKey, DriverDocumentDraft>>
): LocalDriverOnboardingBundle {
  const applicationNumber = generateApplicationNumber();
  const yearNum = Number.parseInt(form.vehicleYear.trim(), 10);
  const application: DriverApplicationRecord = {
    uid: `local_${profileKey}`,
    applicationNumber,
    status: 'pending_review',
    firstName: form.firstName.trim().slice(0, 60),
    lastName: form.lastName.trim().slice(0, 60),
    email: form.email.trim().slice(0, 120),
    phone: form.phone.trim().slice(0, 20),
    city: form.city.trim().slice(0, 60),
    cooperationType: form.cooperationType,
    partnerCode:
      form.cooperationType === 'fleet_partner' ? form.partnerCode.trim().slice(0, 80) : '',
    nip: form.cooperationType === 'jdg' ? form.nip.replace(/[\s-]/g, '').slice(0, 15) : '',
    vehicleMake: form.vehicleMake.trim().slice(0, 50),
    vehicleModel: form.vehicleModel.trim().slice(0, 60),
    vehicleYear: Math.max(2005, Math.min(2030, Number.isInteger(yearNum) ? yearNum : 2020)),
    vehiclePlate: form.vehiclePlate.trim().toUpperCase().slice(0, 16),
    vehicleColor: form.vehicleColor.trim().slice(0, 40),
    acceptedTerms: true,
    acceptedRodo: true,
    reviewNote:
      'Twoje zgłoszenie zostało przyjęte. Zespół weryfikacji sprawdza kompletność dokumentów (zwykle 24–48 godzin).',
    estimatedReviewWindow: '24–48 godz.',
    createdAt: null,
    updatedAt: null,
  };

  const documents: Partial<Record<DriverDocumentKey, DriverDocumentRecord>> = {};
  for (const spec of DRIVER_DOCUMENT_SPECS) {
    const draft = docs[spec.key];
    if (!draft) {
      throw new Error(`Brakuje dokumentu: ${spec.title}`);
    }
    documents[spec.key] = {
      uid: `local_${profileKey}`,
      docKey: spec.key,
      fileName: draft.fileName.trim().slice(0, 160),
      mimeType: draft.mimeType,
      fileSizeBytes: Math.max(1, Math.min(MAX_UPLOAD_FILE_BYTES, Math.round(draft.fileSizeBytes))),
      sourceKind: draft.sourceKind,
      previewDataUrl: draft.previewDataUrl.slice(0, MAX_PREVIEW_DATA_URL_LENGTH),
      status: 'pending',
      rejectionReason: '',
      createdAt: null,
      updatedAt: null,
    };
  }

  const bundle: LocalDriverOnboardingBundle = { application, documents };
  saveLocalDriverOnboarding(profileKey, bundle);
  return bundle;
}

export function reuploadDriverDocumentLocal(
  profileKey: string,
  docKey: DriverDocumentKey,
  draft: DriverDocumentDraft
): LocalDriverOnboardingBundle {
  const bundle = loadLocalDriverOnboarding(profileKey);
  if (!bundle.application) return bundle;
  const nextDocs: Partial<Record<DriverDocumentKey, DriverDocumentRecord>> = {
    ...bundle.documents,
    [docKey]: {
      uid: bundle.application.uid,
      docKey,
      fileName: draft.fileName.trim().slice(0, 160),
      mimeType: draft.mimeType,
      fileSizeBytes: Math.max(1, Math.min(MAX_UPLOAD_FILE_BYTES, Math.round(draft.fileSizeBytes))),
      sourceKind: draft.sourceKind,
      previewDataUrl: draft.previewDataUrl.slice(0, MAX_PREVIEW_DATA_URL_LENGTH),
      status: 'pending',
      rejectionReason: '',
      createdAt: null,
      updatedAt: null,
    },
  };
  const nextApp: DriverApplicationRecord = {
    ...bundle.application,
    status: 'pending_review',
    reviewNote: 'Otrzymaliśmy poprawiony dokument. Ponowna weryfikacja potrwa do 24 godzin.',
  };
  const nextBundle: LocalDriverOnboardingBundle = { application: nextApp, documents: nextDocs };
  saveLocalDriverOnboarding(profileKey, nextBundle);
  return nextBundle;
}

export function advanceVerificationSimulationLocal(
  profileKey: string,
  mode: 'request_fix' | 'approve_all'
): LocalDriverOnboardingBundle {
  const bundle = loadLocalDriverOnboarding(profileKey);
  if (!bundle.application) return bundle;
  const nextDocs: Partial<Record<DriverDocumentKey, DriverDocumentRecord>> = { ...bundle.documents };
  for (const spec of DRIVER_DOCUMENT_SPECS) {
    const needsFix = mode === 'request_fix' && spec.key === 'registration_taxi_oc';
    const existing = nextDocs[spec.key];
    nextDocs[spec.key] = {
      uid: bundle.application.uid,
      docKey: spec.key,
      fileName: existing?.fileName || spec.gameArchiveFileName,
      mimeType: existing?.mimeType || spec.gameArchiveMime,
      fileSizeBytes: existing?.fileSizeBytes || spec.gameArchiveSizeBytes,
      sourceKind: existing?.sourceKind || 'game_archive',
      previewDataUrl: existing?.previewDataUrl || '',
      status: needsFix ? 'needs_fix' : 'approved',
      rejectionReason: needsFix
        ? 'Pieczątka TAXI w dowodzie rejestracyjnym jest częściowo nieczytelna. Prześlij wyraźniejsze zdjęcie lub plik PDF.'
        : '',
      createdAt: null,
      updatedAt: null,
    };
  }
  const nextApp: DriverApplicationRecord = {
    ...bundle.application,
    status: mode === 'request_fix' ? 'action_required' : 'approved',
    reviewNote:
      mode === 'request_fix'
        ? '5 z 6 dokumentów zaakceptowano. Popraw jeden załącznik oznaczony poniżej, aby aktywować konto kierowcy.'
        : 'Gratulacje! Wszystkie dokumenty zostały pozytywnie zweryfikowane. Twoje konto kierowcy Uber Drive jest aktywne.',
  };
  const nextBundle: LocalDriverOnboardingBundle = { application: nextApp, documents: nextDocs };
  saveLocalDriverOnboarding(profileKey, nextBundle);
  return nextBundle;
}

function generateApplicationNumber(): string {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `UD-${digits}`;
}

export function subscribeDriverOnboarding(
  uid: string,
  onApplication: (app: DriverApplicationRecord | null) => void,
  onDocuments: (docs: Record<DriverDocumentKey, DriverDocumentRecord>) => void,
  onLoaded: () => void,
  onError: (err: Error) => void
): () => void {
  const appPath = `driverApplications/${uid}`;
  const docsPath = `driverApplications/${uid}/documents`;
  let appReady = false;
  let docsReady = false;

  const markReady = () => {
    if (appReady && docsReady) onLoaded();
  };

  const unsubApp = onSnapshot(
    doc(db, 'driverApplications', uid),
    (snap) => {
      appReady = true;
      if (snap.exists()) {
        onApplication(snap.data() as DriverApplicationRecord);
      } else {
        onApplication(null);
      }
      markReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, appPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const docsQuery = query(
    collection(db, 'driverApplications', uid, 'documents'),
    where('uid', '==', uid),
    limit(20)
  );

  const unsubDocs = onSnapshot(
    docsQuery,
    (snapshot) => {
      docsReady = true;
      const map = {} as Record<DriverDocumentKey, DriverDocumentRecord>;
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as DriverDocumentRecord;
        map[data.docKey] = data;
      });
      onDocuments(map);
      markReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, docsPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  return () => {
    unsubApp();
    unsubDocs();
  };
}

export async function submitDriverApplicationToCloud(
  uid: string,
  form: DriverApplicationFormInput,
  docs: Partial<Record<DriverDocumentKey, DriverDocumentDraft>>
): Promise<string> {
  if (!UID_REGEX.test(uid)) {
    throw new Error('Nieprawidłowy identyfikator konta użytkownika.');
  }

  const appPath = `driverApplications/${uid}`;
  const applicationNumber = generateApplicationNumber();
  const yearNum = Number.parseInt(form.vehicleYear.trim(), 10);

  const appPayload = {
    uid,
    applicationNumber,
    status: 'pending_review' as ApplicationStatus,
    firstName: form.firstName.trim().slice(0, 60),
    lastName: form.lastName.trim().slice(0, 60),
    email: form.email.trim().slice(0, 120),
    phone: form.phone.trim().slice(0, 20),
    city: form.city.trim().slice(0, 60),
    cooperationType: form.cooperationType,
    partnerCode:
      form.cooperationType === 'fleet_partner' ? form.partnerCode.trim().slice(0, 80) : '',
    nip: form.cooperationType === 'jdg' ? form.nip.replace(/[\s-]/g, '').slice(0, 15) : '',
    vehicleMake: form.vehicleMake.trim().slice(0, 50),
    vehicleModel: form.vehicleModel.trim().slice(0, 60),
    vehicleYear: Math.max(2005, Math.min(2030, Number.isInteger(yearNum) ? yearNum : 2020)),
    vehiclePlate: form.vehiclePlate.trim().toUpperCase().slice(0, 16),
    vehicleColor: form.vehicleColor.trim().slice(0, 40),
    acceptedTerms: true,
    acceptedRodo: true,
    reviewNote:
      'Twoje zgłoszenie zostało przyjęte. Zespół weryfikacji sprawdza kompletność dokumentów (zwykle 24–48 godzin).',
    estimatedReviewWindow: '24–48 godz.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'driverApplications', uid), appPayload);

    for (const spec of DRIVER_DOCUMENT_SPECS) {
      const draft = docs[spec.key];
      if (!draft) {
        throw new Error(`Brakuje dokumentu: ${spec.title}`);
      }
      batch.set(doc(db, 'driverApplications', uid, 'documents', spec.key), {
        uid,
        docKey: spec.key,
        fileName: draft.fileName.trim().slice(0, 160),
        mimeType: draft.mimeType,
        fileSizeBytes: Math.max(1, Math.min(MAX_UPLOAD_FILE_BYTES, Math.round(draft.fileSizeBytes))),
        sourceKind: draft.sourceKind,
        previewDataUrl: draft.previewDataUrl.slice(0, MAX_PREVIEW_DATA_URL_LENGTH),
        status: 'pending' as DocumentVerificationStatus,
        rejectionReason: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return applicationNumber;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, appPath);
  }
}

export async function reuploadDriverDocumentToCloud(
  uid: string,
  docKey: DriverDocumentKey,
  draft: DriverDocumentDraft
): Promise<void> {
  const docPath = `driverApplications/${uid}/documents/${docKey}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'driverApplications', uid, 'documents', docKey), {
      fileName: draft.fileName.trim().slice(0, 160),
      mimeType: draft.mimeType,
      fileSizeBytes: Math.max(1, Math.min(MAX_UPLOAD_FILE_BYTES, Math.round(draft.fileSizeBytes))),
      sourceKind: draft.sourceKind,
      previewDataUrl: draft.previewDataUrl.slice(0, MAX_PREVIEW_DATA_URL_LENGTH),
      status: 'pending' as DocumentVerificationStatus,
      rejectionReason: '',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'driverApplications', uid), {
      status: 'pending_review' as ApplicationStatus,
      reviewNote:
        'Otrzymaliśmy poprawiony dokument. Ponowna weryfikacja potrwa do 24 godzin.',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function advanceVerificationSimulationInCloud(
  uid: string,
  mode: 'request_fix' | 'approve_all'
): Promise<void> {
  const appPath = `driverApplications/${uid}`;
  try {
    const batch = writeBatch(db);
    for (const spec of DRIVER_DOCUMENT_SPECS) {
      const needsFix = mode === 'request_fix' && spec.key === 'registration_taxi_oc';
      batch.update(doc(db, 'driverApplications', uid, 'documents', spec.key), {
        status: (needsFix ? 'needs_fix' : 'approved') as DocumentVerificationStatus,
        rejectionReason: needsFix
          ? 'Pieczątka TAXI w dowodzie rejestracyjnym jest częściowo nieczytelna. Prześlij wyraźniejsze zdjęcie lub plik PDF.'
          : '',
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'driverApplications', uid), {
      status: (mode === 'request_fix' ? 'action_required' : 'approved') as ApplicationStatus,
      reviewNote:
        mode === 'request_fix'
          ? '5 z 6 dokumentów zaakceptowano. Popraw jeden załącznik oznaczony poniżej, aby aktywować konto kierowcy.'
          : 'Gratulacje! Wszystkie dokumenty zostały pozytywnie zweryfikowane. Twoje konto kierowcy Uber Drive jest aktywne.',
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, appPath);
  }
}
