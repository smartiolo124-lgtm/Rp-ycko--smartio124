import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  FolderCheck,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { auth, testFirestoreConnection } from '../../firebase';
import {
  ensureUberDriverState,
  syncUberPortalApprovalToSave,
} from '../../game/uberDriverSystem';
import type { SaveGame } from '../../game/types';
import {
  advanceVerificationSimulationInCloud,
  advanceVerificationSimulationLocal,
  createGameArchiveDocumentDraft,
  DRIVER_DOCUMENT_SPECS,
  FLEET_PARTNER_SUGGESTIONS,
  formatFileSizePL,
  isVerifiedCloudUser,
  loadLocalDriverOnboarding,
  POLISH_DRIVER_CITIES,
  processUploadedDriverFile,
  reuploadDriverDocumentLocal,
  reuploadDriverDocumentToCloud,
  signInDriverWithGoogle,
  signOutDriver,
  submitDriverApplicationLocal,
  submitDriverApplicationToCloud,
  subscribeDriverOnboarding,
  validateStep1Personal,
  validateStep2Cooperation,
  validateStep3Vehicle,
  validateStep4Documents,
  validateStep5Consents,
  type DriverApplicationFormInput,
  type DriverApplicationRecord,
  type DriverDocumentDraft,
  type DriverDocumentKey,
  type DriverDocumentRecord,
  type DriverDocumentSpec,
  type StepValidationErrors,
} from '../../services/uberDriveOnboardingService';

export interface PhoneUberDrivePortalProps {
  save: SaveGame;
  onUpdateSave?: (next: SaveGame) => void;
  onOpenUberApp?: () => void;
}

type PortalView = 'landing' | 'register' | 'status';
type FormStep = 1 | 2 | 3 | 4 | 5;

const STEP_META: Record<FormStep, { short: string; title: string; subtitle: string }> = {
  1: {
    short: 'Dane',
    title: 'Dane podstawowe',
    subtitle: 'Utwórz profil kierowcy i wybierz miasto wykonywania przewozów.',
  },
  2: {
    short: 'Współpraca',
    title: 'Forma współpracy',
    subtitle: 'Wybierz rozliczanie przez własną działalność lub partnera flotowego.',
  },
  3: {
    short: 'Pojazd',
    title: 'Dane pojazdu',
    subtitle: 'Wpisz parametry samochodu z wpisem TAXI w dowodzie rejestracyjnym.',
  },
  4: {
    short: 'Dokumenty',
    title: 'Wymagane dokumenty',
    subtitle: 'Wgraj pliki PDF, JPG lub PNG. Weryfikacja trwa zwykle 24–48 godzin.',
  },
  5: {
    short: 'Zgody',
    title: 'Podsumowanie i zgody',
    subtitle: 'Sprawdź poprawność danych i zaakceptuj wymagane zgody formalne.',
  },
};

function buildInitialForm(save: SaveGame, user: User | null): DriverApplicationFormInput {
  const parts = (save.playerName || '').trim().split(/\s+/).filter(Boolean);
  const firstCar = (save.ownedCars || []).find((c) => !c.confiscatedByPolice) || null;
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' ') || '',
    email: user?.email || '',
    phone: '',
    password: '',
    city: 'Nowe Miasto Bursztynowe',
    cooperationType: 'fleet_partner',
    partnerCode: '',
    nip: '',
    vehicleMake: firstCar?.config.brand || '',
    vehicleModel: firstCar?.config.modelName || '',
    vehicleYear: firstCar ? String(firstCar.year) : String(new Date().getFullYear() - 3),
    vehiclePlate: firstCar?.plateNumber || '',
    vehicleColor: firstCar?.config.paintName || '',
    acceptedTerms: false,
    acceptedRodo: false,
  };
}

// ============================================================================
// React Error Boundary for Firestore / Runtime Resilience
// ============================================================================
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class UberDriveErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Wystąpił nieoczekiwany błąd połączenia z usługą.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 overflow-y-auto bg-[#090C0B] text-zinc-100 p-4 flex flex-col items-center justify-center text-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-xs">
            <h3 className="font-display text-base font-bold text-white">
              Problem z połączeniem Uber Drive
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Nie udało się zsynchronizować danych konta kierowcy z chmurą Firebase. Spróbuj ponownie.
            </p>
          </div>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="min-h-[44px] px-5 rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
          >
            Odśwież portal
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// Inner Portal Implementation
// ============================================================================
const PhoneUberDrivePortalInner: React.FC<PhoneUberDrivePortalProps> = ({
  save,
  onUpdateSave,
  onOpenUberApp,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [simBusy, setSimBusy] = useState(false);
  const [reuploadingKey, setReuploadingKey] = useState<DriverDocumentKey | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'ok' | 'info' | 'err'; text: string } | null>(null);

  const localProfileKey = useMemo(() => {
    const raw = (save.playerName || 'default').trim().toLowerCase();
    return raw.replace(/[^a-z0-9_-]+/g, '_') || 'default';
  }, [save.playerName]);

  // Cloud state from Firestore + local persistence fallback
  const [cloudApplication, setCloudApplication] = useState<DriverApplicationRecord | null>(null);
  const [cloudDocs, setCloudDocs] = useState<Partial<Record<DriverDocumentKey, DriverDocumentRecord>>>({});
  const [localBundle, setLocalBundle] = useState(() => loadLocalDriverOnboarding(localProfileKey));

  const usingCloudSession = Boolean(isVerifiedCloudUser(firebaseUser) && (cloudApplication || !localBundle.application));
  const application = cloudApplication || localBundle.application;
  const activeDocs = cloudApplication ? cloudDocs : localBundle.documents;

  // Local navigation & 5-step wizard state
  const [view, setView] = useState<PortalView>('landing');
  const [step, setStep] = useState<FormStep>(1);
  const [showPassword, setShowPassword] = useState(false);
  const [legalModal, setLegalModal] = useState<'terms' | 'rodo' | null>(null);
  const [simPanelOpen, setSimPanelOpen] = useState(false);

  const [form, setForm] = useState<DriverApplicationFormInput>(() =>
    buildInitialForm(save, auth.currentUser)
  );
  const [draftDocs, setDraftDocs] = useState<Partial<Record<DriverDocumentKey, DriverDocumentDraft>>>({});
  const [errors, setErrors] = useState<StepValidationErrors>({});

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastSyncedAppKeyRef = useRef<string>('');

  const availableGarageCars = useMemo(
    () => (save.ownedCars || []).filter((c) => !c.confiscatedByPolice),
    [save.ownedCars]
  );

  useEffect(() => {
    setLocalBundle(loadLocalDriverOnboarding(localProfileKey));
  }, [localProfileKey]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user?.email) {
        setForm((prev) => (prev.email ? prev : { ...prev, email: user.email || '' }));
      }
      if (!user || !isVerifiedCloudUser(user)) {
        setCloudApplication(null);
        setCloudDocs({});
        setCloudLoading(false);
      }
    });
    return unsub;
  }, []);

  // Attach Firestore real-time listeners strictly for verified Google accounts
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid || !isVerifiedCloudUser(firebaseUser)) {
      setCloudLoading(false);
      return;
    }

    setCloudLoading(true);
    setCloudError(null);

    let settled = false;
    const loadingFallbackTimer = window.setTimeout(() => {
      if (!settled) {
        setCloudLoading(false);
      }
    }, 12000);

    void testFirestoreConnection();

    const unsubscribe = subscribeDriverOnboarding(
      uid,
      (appRecord) => {
        setCloudApplication(appRecord);
      },
      (docsMap) => {
        setCloudDocs(docsMap);
      },
      () => {
        settled = true;
        window.clearTimeout(loadingFallbackTimer);
        setCloudLoading(false);
      },
      (err) => {
        settled = true;
        window.clearTimeout(loadingFallbackTimer);
        setCloudLoading(false);
        // Ignore Firestore permission errors silently if fallback local profile exists
        if (!localBundle.application) {
          setCloudError(err.message);
        }
      }
    );

    return () => {
      window.clearTimeout(loadingFallbackTimer);
      unsubscribe();
    };
  }, [authReady, firebaseUser, localBundle.application]);

  // Mirror driver onboarding & full approval activation into game save
  useEffect(() => {
    if (!onUpdateSave || !application) return;
    const currentUber = ensureUberDriverState(save);
    const syncKey = `${application.applicationNumber}:${application.status}:${application.vehiclePlate}:${currentUber.accountVerifiedActive ? '1' : '0'}`;
    if (lastSyncedAppKeyRef.current === syncKey) return;
    lastSyncedAppKeyRef.current = syncKey;

    const nextSave = syncUberPortalApprovalToSave(save, application);
    if (nextSave !== save) {
      onUpdateSave(nextSave);
    }
  }, [application, onUpdateSave, save]);

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (kind: 'ok' | 'info' | 'err', text: string) => {
    setToast({ kind, text });
  };

  const updateField = <K extends keyof DriverApplicationFormInput>(
    field: K,
    value: DriverApplicationFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleGoogleSignIn = async (redirectToStatusIfFound = true) => {
    setAuthBusy(true);
    setCloudError(null);
    try {
      const user = await signInDriverWithGoogle();
      if (user.email) {
        setForm((prev) => (prev.email ? prev : { ...prev, email: user.email || '' }));
      }
      showToast('ok', `Zalogowano jako ${user.email || user.displayName || 'Kierowca'}.`);
      if (redirectToStatusIfFound) {
        setView('status');
        scrollToTop();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        showToast('info', 'Logowanie Google anulowane — możesz złożyć wniosek bezpośrednio w trybie lokalnym.');
      } else {
        showToast('info', msg || 'Logowanie Google niedostępne — rejestracja zapisze się lokalnie w profilu gry.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutDriver();
      setView('landing');
      showToast('info', 'Wylogowano z portalu Uber Drive.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStartRegistration = () => {
    if (application) {
      setView('status');
      scrollToTop();
      return;
    }
    setErrors({});
    setStep(1);
    setView('register');
    scrollToTop();
  };

  const handlePrefillFromPlayer = () => {
    const parts = (save.playerName || 'Jan Kowalski').trim().split(/\s+/).filter(Boolean);
    const first = parts[0] || 'Jan';
    const last = parts.slice(1).join(' ') || 'Kowalski';
    const slug = `${first}.${last}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9.]+/g, '');
    setForm((prev) => ({
      ...prev,
      firstName: first,
      lastName: last,
      email: firebaseUser?.email || prev.email || `${slug}@poczta.pl`,
      phone: prev.phone || '+48 512 408 910',
      city: prev.city || 'Nowe Miasto Bursztynowe',
    }));
    setErrors({});
    showToast('info', 'Uzupełniono dane podstawowe z profilu postaci.');
  };

  const handleSelectOwnedCar = (carId: string) => {
    const car = availableGarageCars.find((c) => c.id === carId);
    if (!car) return;
    setForm((prev) => ({
      ...prev,
      vehicleMake: car.config.brand,
      vehicleModel: car.config.modelName,
      vehicleYear: String(car.year),
      vehiclePlate: car.plateNumber.toUpperCase(),
      vehicleColor: car.config.paintName || 'Czarny metalik',
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.vehicleMake;
      delete next.vehicleModel;
      delete next.vehicleYear;
      delete next.vehiclePlate;
      delete next.vehicleColor;
      return next;
    });
    showToast('info', `Wczytano pojazd: ${car.config.brand} ${car.config.modelName}.`);
  };

  const handleFileUploadForStep4 = async (
    spec: DriverDocumentSpec,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const result = await processUploadedDriverFile(file, spec);
    if (result.error || !result.draft) {
      setErrors((prev) => ({ ...prev, [spec.key]: result.error || 'Błąd odczytu pliku.' }));
      return;
    }

    setDraftDocs((prev) => ({ ...prev, [spec.key]: result.draft }));
    setErrors((prev) => {
      if (!prev[spec.key]) return prev;
      const next = { ...prev };
      delete next[spec.key];
      return next;
    });
  };

  const handleAttachArchiveSingle = (spec: DriverDocumentSpec) => {
    const draft = createGameArchiveDocumentDraft(spec);
    setDraftDocs((prev) => ({ ...prev, [spec.key]: draft }));
    setErrors((prev) => {
      if (!prev[spec.key]) return prev;
      const next = { ...prev };
      delete next[spec.key];
      return next;
    });
  };

  const handleAttachAllMissingArchive = () => {
    setDraftDocs((prev) => {
      const next = { ...prev };
      for (const spec of DRIVER_DOCUMENT_SPECS) {
        if (!next[spec.key]) {
          next[spec.key] = createGameArchiveDocumentDraft(spec);
        }
      }
      return next;
    });
    setErrors({});
    showToast('info', 'Załączono komplet dokumentów z akt postaci w grze.');
  };

  const handleNextStep = () => {
    let stepErrors: StepValidationErrors = {};
    if (step === 1) stepErrors = validateStep1Personal(form);
    if (step === 2) stepErrors = validateStep2Cooperation(form);
    if (step === 3) stepErrors = validateStep3Vehicle(form);
    if (step === 4) stepErrors = validateStep4Documents(draftDocs);

    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      showToast('err', 'Popraw zaznaczone pola przed przejściem dalej.');
      return;
    }

    setErrors({});
    setStep((prev) => Math.min(5, prev + 1) as FormStep);
    scrollToTop();
  };

  const handlePrevStep = () => {
    setErrors({});
    if (step === 1) {
      setView('landing');
    } else {
      setStep((prev) => Math.max(1, prev - 1) as FormStep);
    }
    scrollToTop();
  };

  const handleSubmitApplication = async () => {
    // Re-validate all 5 steps defensively before saving
    const allErrors: StepValidationErrors = {
      ...validateStep1Personal(form),
      ...validateStep2Cooperation(form),
      ...validateStep3Vehicle(form),
      ...validateStep4Documents(draftDocs),
      ...validateStep5Consents(form),
    };

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      showToast('err', 'Sprawdź wymagane zgody i kompletność wszystkich sekcji.');
      return;
    }

    setSubmitBusy(true);
    setCloudError(null);
    try {
      if (isVerifiedCloudUser(firebaseUser) && firebaseUser) {
        try {
          const appNumber = await submitDriverApplicationToCloud(firebaseUser.uid, form, draftDocs);
          showToast('ok', `Zgłoszenie ${appNumber} zostało wysłane do weryfikacji!`);
          setView('status');
          scrollToTop();
          return;
        } catch {
          // Graceful fallback to local onboarding profile if Firestore write fails
        }
      }

      const bundle = submitDriverApplicationLocal(localProfileKey, form, draftDocs);
      setLocalBundle(bundle);
      showToast(
        'ok',
        `Zgłoszenie ${bundle.application?.applicationNumber || ''} zostało przyjęte do weryfikacji!`
      );
      setView('status');
      scrollToTop();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setCloudError(msg);
      showToast('err', 'Nie udało się zapisać zgłoszenia. Sprawdź dane i spróbuj ponownie.');
    } finally {
      setSubmitBusy(false);
    }
  };

  const handleReuploadDocument = async (
    spec: DriverDocumentSpec,
    file: File | null,
    useArchive = false
  ) => {
    setReuploadingKey(spec.key);
    try {
      let draft: DriverDocumentDraft | undefined;
      if (useArchive) {
        draft = {
          ...createGameArchiveDocumentDraft(spec),
          fileName: `poprawiony_${spec.gameArchiveFileName}`,
        };
      } else if (file) {
        const res = await processUploadedDriverFile(file, spec);
        if (res.error || !res.draft) {
          showToast('err', res.error || 'Nieprawidłowy plik.');
          return;
        }
        draft = res.draft;
      }
      if (!draft) return;

      if (cloudApplication && isVerifiedCloudUser(firebaseUser) && firebaseUser) {
        await reuploadDriverDocumentToCloud(firebaseUser.uid, spec.key, draft);
      } else {
        const nextBundle = reuploadDriverDocumentLocal(localProfileKey, spec.key, draft);
        setLocalBundle(nextBundle);
      }
      showToast('ok', `Przesłano poprawiony dokument: ${spec.title}.`);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : String(err));
      showToast('err', 'Błąd podczas przesyłania poprawionego dokumentu.');
    } finally {
      setReuploadingKey(null);
    }
  };

  const handleSimulateVerification = async (mode: 'request_fix' | 'approve_all') => {
    if (!application) return;
    setSimBusy(true);
    try {
      if (cloudApplication && isVerifiedCloudUser(firebaseUser) && firebaseUser) {
        await advanceVerificationSimulationInCloud(firebaseUser.uid, mode);
      } else {
        const nextBundle = advanceVerificationSimulationLocal(localProfileKey, mode);
        setLocalBundle(nextBundle);
        if (mode === 'approve_all' && nextBundle.application && onUpdateSave) {
          const synced = syncUberPortalApprovalToSave(save, nextBundle.application);
          if (synced !== save) onUpdateSave(synced);
        }
      }
      showToast(
        mode === 'approve_all' ? 'ok' : 'info',
        mode === 'approve_all'
          ? 'Weryfikacja zakończona pozytywnie! Konto Uber Drive jest aktywne.'
          : 'Zespół weryfikacji poprosił o poprawę 1 dokumentu (dowód TAXI / OC).'
      );
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : String(err));
      showToast('err', 'Nie udało się zaktualizować statusu weryfikacji.');
    } finally {
      setSimBusy(false);
    }
  };

  // Derived document stats for status view
  const docStats = useMemo(() => {
    let approved = 0;
    let pending = 0;
    let needsFix = 0;
    for (const spec of DRIVER_DOCUMENT_SPECS) {
      const rec = activeDocs[spec.key];
      const st = rec?.status || 'pending';
      if (st === 'approved') approved += 1;
      else if (st === 'needs_fix') needsFix += 1;
      else pending += 1;
    }
    return { approved, pending, needsFix, total: DRIVER_DOCUMENT_SPECS.length };
  }, [activeDocs]);

  const uploadedDraftCount = useMemo(
    () => DRIVER_DOCUMENT_SPECS.filter((s) => Boolean(draftDocs[s.key])).length,
    [draftDocs]
  );

  // Keep status view accessible for both cloud and local applications
  const effectiveView: PortalView = view;

  return (
    <div className="flex-1 flex flex-col h-full bg-[#090C0B] text-zinc-100 overflow-hidden select-none">
      {/* =====================================================================
          CLEAN TOP NAVIGATION BAR (Zero floating stat pills, single CTA slot)
         ===================================================================== */}
      <header className="h-[52px] px-3.5 bg-[#0D1210]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setView('landing');
            scrollToTop();
          }}
          className="flex items-center gap-2 min-h-[44px] text-left cursor-pointer shrink-0"
        >
          <span className="w-7 h-7 rounded-lg bg-lime-400 text-neutral-950 font-black text-xs tracking-tighter flex items-center justify-center shrink-0">
            UD
          </span>
          <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap">
            Uber Drive
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {(usingCloudSession || application) ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setView(application ? 'status' : 'register');
                  scrollToTop();
                }}
                className="min-h-[36px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {application ? 'Status konta' : 'Formularz'}
              </button>
              {firebaseUser && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={authBusy}
                  title="Wyloguj się"
                  className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleGoogleSignIn(true)}
              disabled={authBusy || !authReady}
              className="min-h-[36px] px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-100 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
            >
              {authBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-lime-400" />
              ) : (
                <LogIn className="w-3.5 h-3.5 text-lime-400" />
              )}
              <span>Zaloguj się</span>
            </button>
          )}
        </div>
      </header>

      {/* Inline feedback toast */}
      {toast && (
        <div
          className={`mx-3 mt-2.5 px-3 py-2.5 rounded-xl border text-[11px] font-medium flex items-start justify-between gap-2 shrink-0 ${
            toast.kind === 'ok'
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
              : toast.kind === 'err'
                ? 'bg-rose-950/80 border-rose-500/40 text-rose-200'
                : 'bg-zinc-900 border-white/15 text-zinc-200'
          }`}
        >
          <span className="leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-zinc-400 hover:text-white shrink-0 p-0.5 cursor-pointer"
            aria-label="Zamknij komunikat"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =====================================================================
          SCROLLABLE MAIN VIEWPORT
         ===================================================================== */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5"
      >
        {/* ===================================================================
            VIEW 1: LANDING PAGE
           =================================================================== */}
        {effectiveView === 'landing' && (
          <div className="space-y-6 pb-4">
            {/* Hero Block */}
            <section className="rounded-2xl bg-gradient-to-b from-[#131C18] to-[#0D1210] border border-white/10 p-4 sm:p-5 space-y-4">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-lime-400 tracking-wide">
                  Portal Rejestracji Kierowców · Polska
                </p>
                <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight text-white leading-[1.15]">
                  Zacznij zarabiać za kierownicą w Uber Drive
                </h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Zarejestruj konto kierowcy, dodaj pojazd TAXI i prześlij wymagane dokumenty online. Po pozytywnej weryfikacji zalogujesz się bezpośrednio w aplikacji mobilnej.
                </p>
              </div>

              {application ? (
                <div className="space-y-2.5 pt-1">
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-emerald-300 truncate">
                        Zgłoszenie {application.applicationNumber}
                      </p>
                      <p className="text-[11px] text-zinc-300">
                        {application.status === 'approved'
                          ? 'Konto zaakceptowane — możesz już jeździć'
                          : application.status === 'action_required'
                            ? 'Wymagana poprawa 1 dokumentu'
                            : 'Trwa weryfikacja dokumentów (24–48h)'}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-emerald-400 shrink-0" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setView('status');
                      scrollToTop();
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-[0.99] text-neutral-950 font-bold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all"
                  >
                    <span>Przejdź do panelu statusu</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleStartRegistration}
                    className="w-full min-h-[48px] rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-[0.99] text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all shadow-lg shadow-lime-400/10"
                  >
                    <span>Zarejestruj się jako kierowca</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (application || isVerifiedCloudUser(firebaseUser)) {
                        setView('status');
                        scrollToTop();
                      } else {
                        handleGoogleSignIn(true);
                      }
                    }}
                    disabled={authBusy}
                    className="w-full min-h-[44px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <span>Masz już zgłoszenie? Sprawdź status weryfikacji</span>
                  </button>
                </div>
              )}

              <p className="text-[10px] text-zinc-500 pt-1">
                Rejestracja trwa ~5 minut · Weryfikacja 24–48h · Brak opłat startowych
              </p>
            </section>

            {/* Section 2: Jak to działa (3 Editorial Steps) */}
            <section className="space-y-3">
              <div className="space-y-0.5 px-0.5">
                <h2 className="font-display text-base font-bold tracking-tight text-white">
                  Jak to działa
                </h2>
                <p className="text-[11px] text-zinc-400">
                  Trzy proste kroki od rejestracji do pierwszego kursu.
                </p>
              </div>

              <div className="rounded-2xl bg-[#111614] border border-white/10 divide-y divide-white/10 overflow-hidden">
                {[
                  {
                    num: '01',
                    title: 'Zarejestruj się na stronie',
                    desc: 'Podaj dane podstawowe, wybierz JDG lub partnera flotowego oraz wprowadź dane pojazdu.',
                  },
                  {
                    num: '02',
                    title: 'Prześlij dokumenty i poczekaj na weryfikację',
                    desc: 'Wgraj zdjęcie profilowe, prawo jazdy, KRK, badania i dowód z pieczątką TAXI. Weryfikacja trwa 24–48h.',
                  },
                  {
                    num: '03',
                    title: 'Zaloguj się w aplikacji i zacznij jeździć',
                    desc: 'Po akceptacji dokumentów pobierz lub otwórz aplikację Uber Drive i odbieraj zlecenia w mieście.',
                  },
                ].map((item) => (
                  <div key={item.num} className="p-3.5 flex items-start gap-3">
                    <span className="font-mono text-xs font-bold tabular-nums text-lime-400 pt-0.5 shrink-0">
                      {item.num}
                    </span>
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-xs font-bold text-white leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 3: Wymagania */}
            <section className="space-y-3">
              <div className="space-y-0.5 px-0.5">
                <h2 className="font-display text-base font-bold tracking-tight text-white">
                  Wymagania dla kierowców
                </h2>
                <p className="text-[11px] text-zinc-400">
                  Przygotuj poniższe dokumenty przed rozpoczęciem formularza.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    icon: UserCheck,
                    title: 'Wiek minimum 18 lat',
                    desc: 'Pełna zdolność do czynności prawnych i ukończony wymagany wiek kierowcy.',
                  },
                  {
                    icon: FileCheck2,
                    title: 'Prawo jazdy kat. B',
                    desc: 'Ważne polskie lub unijne prawo jazdy kategorii B (skan przodu i tyłu).',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Niekaralność (KRK)',
                    desc: 'Aktualne zaświadczenie o niekaralności oraz ważne badania lekarskie i psychologiczne.',
                  },
                  {
                    icon: Car,
                    title: 'Auto z pieczątką TAXI',
                    desc: 'Sprawny samochód z wpisem TAXI w dowodzie rejestracyjnym i ważną polisą OC.',
                  },
                ].map((req) => {
                  const Icon = req.icon;
                  return (
                    <div
                      key={req.title}
                      className="rounded-2xl bg-[#111614] border border-white/10 p-3.5 flex items-start gap-3"
                    >
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <h3 className="text-xs font-bold text-white leading-snug">
                          {req.title}
                        </h3>
                        <p className="text-[11px] text-zinc-400 leading-relaxed">
                          {req.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Bottom Conversion Banner */}
            {!application && (
              <section className="rounded-2xl bg-[#131C18] border border-lime-400/25 p-4 space-y-3">
                <div className="space-y-1">
                  <h3 className="font-display text-sm font-bold text-white">
                    Gotowy do wyjazdu na trasę?
                  </h3>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Wypełnij zgłoszenie teraz — stan weryfikacji dokumentów sprawdzisz w dowolnym momencie po zalogowaniu.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleStartRegistration}
                  className="w-full min-h-[48px] rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span>Zarejestruj się jako kierowca</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </section>
            )}

            {/* Quiet Footer */}
            <footer className="pt-2 pb-2 border-t border-white/10 text-center space-y-1">
              <p className="text-[10px] text-zinc-500">
                Uber Drive Polska · Portal Onboardingu Kierowców
              </p>
              <div className="flex items-center justify-center gap-3 text-[10px] text-zinc-400">
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="hover:text-white underline-offset-2 hover:underline cursor-pointer"
                >
                  Regulamin
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setLegalModal('rodo')}
                  className="hover:text-white underline-offset-2 hover:underline cursor-pointer"
                >
                  Polityka prywatności (RODO)
                </button>
              </div>
            </footer>
          </div>
        )}

        {/* ===================================================================
            VIEW 2: MULTI-STEP REGISTRATION WIZARD (5 STEPS)
           =================================================================== */}
        {effectiveView === 'register' && (
          <div className="space-y-4 pb-6">
            {/* Step Progress Header */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono font-bold tabular-nums text-lime-400">
                  Krok {step} z 5
                </span>
                <span className="text-zinc-400 truncate">
                  {STEP_META[step].title}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {([1, 2, 3, 4, 5] as FormStep[]).map((s) => (
                  <div
                    key={s}
                    className={`h-1.5 rounded-full transition-colors ${
                      s <= step ? 'bg-lime-400' : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>

              <div className="pt-1">
                <h2 className="font-display text-lg font-bold tracking-tight text-white">
                  {STEP_META[step].title}
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                  {STEP_META[step].subtitle}
                </p>
              </div>
            </div>

            {/* ---------------------------------------------------------------
                STEP 1: DANE PODSTAWOWE
               --------------------------------------------------------------- */}
            {step === 1 && (
              <div className="space-y-3.5">
                <button
                  type="button"
                  onClick={handlePrefillFromPlayer}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span>Uzupełnij automatycznie z profilu gracza</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-300">
                      Imię *
                    </label>
                    <input
                      type="text"
                      value={form.firstName}
                      onChange={(e) => updateField('firstName', e.target.value)}
                      placeholder="np. Jan"
                      maxLength={60}
                      className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none ${
                        errors.firstName
                          ? 'border-rose-500'
                          : 'border-white/15 focus:border-lime-400'
                      }`}
                    />
                    {errors.firstName && (
                      <p className="text-[10px] text-rose-400">{errors.firstName}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-300">
                      Nazwisko *
                    </label>
                    <input
                      type="text"
                      value={form.lastName}
                      onChange={(e) => updateField('lastName', e.target.value)}
                      placeholder="np. Kowalski"
                      maxLength={60}
                      className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none ${
                        errors.lastName
                          ? 'border-rose-500'
                          : 'border-white/15 focus:border-lime-400'
                      }`}
                    />
                    {errors.lastName && (
                      <p className="text-[10px] text-rose-400">{errors.lastName}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-300">
                    Adres e-mail *
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="jan.kowalski@poczta.pl"
                    maxLength={120}
                    className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none ${
                      errors.email
                        ? 'border-rose-500'
                        : 'border-white/15 focus:border-lime-400'
                    }`}
                  />
                  {errors.email && <p className="text-[10px] text-rose-400">{errors.email}</p>}
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-300">
                    Numer telefonu *
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+48 512 408 910"
                    maxLength={20}
                    className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs text-white font-mono placeholder:font-sans placeholder:text-zinc-500 focus:outline-none ${
                      errors.phone
                        ? 'border-rose-500'
                        : 'border-white/15 focus:border-lime-400'
                    }`}
                  />
                  {errors.phone && <p className="text-[10px] text-rose-400">{errors.phone}</p>}
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-300">
                    Hasło do aplikacji kierowcy *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      placeholder="Min. 8 znaków, litera i cyfra"
                      maxLength={72}
                      className={`w-full min-h-[44px] rounded-xl bg-[#111614] border pl-3 pr-11 text-xs text-white placeholder:text-zinc-500 focus:outline-none ${
                        errors.password
                          ? 'border-rose-500'
                          : 'border-white/15 focus:border-lime-400'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                      aria-label={showPassword ? 'Ukryj hasło' : 'Pokaż hasło'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password ? (
                    <p className="text-[10px] text-rose-400">{errors.password}</p>
                  ) : (
                    <p className="text-[10px] text-zinc-500">
                      Hasło służy wyłącznie do konfiguracji dostępu — konto w chmurze zabezpiecza Firebase Auth.
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-300">
                    Miasto, w którym chcesz jeździć *
                  </label>
                  <select
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs text-white focus:outline-none ${
                      errors.city
                        ? 'border-rose-500'
                        : 'border-white/15 focus:border-lime-400'
                    }`}
                  >
                    {POLISH_DRIVER_CITIES.map((city) => (
                      <option key={city} value={city} className="bg-[#111614] text-white">
                        {city}
                      </option>
                    ))}
                  </select>
                  {errors.city && <p className="text-[10px] text-rose-400">{errors.city}</p>}
                </div>
              </div>
            )}

            {/* ---------------------------------------------------------------
                STEP 2: FORMA WSPÓŁPRACY
               --------------------------------------------------------------- */}
            {step === 2 && (
              <div className="space-y-3.5">
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => updateField('cooperationType', 'jdg')}
                    className={`w-full rounded-2xl border p-4 text-left flex items-start gap-3 cursor-pointer transition-colors ${
                      form.cooperationType === 'jdg'
                        ? 'bg-emerald-500/10 border-lime-400'
                        : 'bg-[#111614] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        form.cooperationType === 'jdg'
                          ? 'bg-lime-400 text-neutral-950'
                          : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">
                          Własna działalność (JDG)
                        </span>
                        {form.cooperationType === 'jdg' && (
                          <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        Rozliczasz się bezpośrednio z Uber Drive na podstawie własnej firmy oraz własnej licencji TAXI.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateField('cooperationType', 'fleet_partner')}
                    className={`w-full rounded-2xl border p-4 text-left flex items-start gap-3 cursor-pointer transition-colors ${
                      form.cooperationType === 'fleet_partner'
                        ? 'bg-emerald-500/10 border-lime-400'
                        : 'bg-[#111614] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        form.cooperationType === 'fleet_partner'
                          ? 'bg-lime-400 text-neutral-950'
                          : 'bg-white/5 text-zinc-300'
                      }`}
                    >
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">
                          Partner flotowy
                        </span>
                        {form.cooperationType === 'fleet_partner' && (
                          <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        Jeździsz bez zakładania firmy — partner flotowy obsługuje licencję TAXI i cotygodniowe wypłaty.
                      </p>
                    </div>
                  </button>
                </div>

                {form.cooperationType === 'fleet_partner' ? (
                  <div className="rounded-2xl bg-[#111614] border border-white/10 p-3.5 space-y-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-zinc-300">
                        Kod lub nazwa partnera flotowego *
                      </label>
                      <input
                        type="text"
                        value={form.partnerCode}
                        onChange={(e) => updateField('partnerCode', e.target.value)}
                        placeholder="np. MB-FLOTA-24 lub nazwa partnera"
                        maxLength={80}
                        className={`w-full min-h-[44px] rounded-xl bg-[#090C0B] border px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none ${
                          errors.partnerCode
                            ? 'border-rose-500'
                            : 'border-white/15 focus:border-lime-400'
                        }`}
                      />
                      {errors.partnerCode && (
                        <p className="text-[10px] text-rose-400">{errors.partnerCode}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[10px] text-zinc-400">
                        Popularni partnerzy w Twoim mieście:
                      </p>
                      <div className="space-y-1.5">
                        {FLEET_PARTNER_SUGGESTIONS.map((p) => (
                          <button
                            key={p.code}
                            type="button"
                            onClick={() => updateField('partnerCode', `${p.code} (${p.name})`)}
                            className="w-full min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                          >
                            <span className="text-[11px] font-semibold text-zinc-200 truncate">
                              {p.name}
                            </span>
                            <span className="font-mono text-[10px] text-lime-400 shrink-0">
                              {p.code}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#111614] border border-white/10 p-3.5 space-y-1.5">
                    <label className="block text-[11px] font-semibold text-zinc-300">
                      Numer NIP działalności (opcjonalnie)
                    </label>
                    <input
                      type="text"
                      value={form.nip}
                      onChange={(e) => updateField('nip', e.target.value)}
                      placeholder="10 cyfr, np. 5261040828"
                      maxLength={15}
                      className={`w-full min-h-[44px] rounded-xl bg-[#090C0B] border px-3 text-xs text-white font-mono placeholder:font-sans placeholder:text-zinc-500 focus:outline-none ${
                        errors.nip
                          ? 'border-rose-500'
                          : 'border-white/15 focus:border-lime-400'
                      }`}
                    />
                    {errors.nip ? (
                      <p className="text-[10px] text-rose-400">{errors.nip}</p>
                    ) : (
                      <p className="text-[10px] text-zinc-500">
                        Możesz podać NIP od razu lub uzupełnić dane fakturowe po aktywacji konta.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ---------------------------------------------------------------
                STEP 3: DANE POJAZDU
               --------------------------------------------------------------- */}
            {step === 3 && (
              <div className="space-y-3.5">
                {availableGarageCars.length > 0 && (
                  <div className="rounded-2xl bg-[#111614] border border-emerald-500/25 p-3 space-y-2">
                    <p className="text-[11px] font-semibold text-emerald-300">
                      Wybierz auto ze swojego garażu w grze:
                    </p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {availableGarageCars.map((car) => (
                        <button
                          key={car.id}
                          type="button"
                          onClick={() => handleSelectOwnedCar(car.id)}
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-[#090C0B] hover:bg-white/10 border border-white/15 text-left shrink-0 cursor-pointer transition-colors"
                        >
                          <p className="text-[11px] font-bold text-white whitespace-nowrap">
                            {car.config.brand} {car.config.modelName}
                          </p>
                          <p className="text-[10px] font-mono text-zinc-400 whitespace-nowrap">
                            {car.year} · {car.plateNumber}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-300">
                      Marka *
                    </label>
                    <input
                      type="text"
                      value={form.vehicleMake}
                      onChange={(e) => updateField('vehicleMake', e.target.value)}
                      placeholder="np. Toyota"
                      maxLength={50}
                      className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none ${
                        errors.vehicleMake
                          ? 'border-rose-500'
                          : 'border-white/15 focus:border-lime-400'
                      }`}
                    />
                    {errors.vehicleMake && (
                      <p className="text-[10px] text-rose-400">{errors.vehicleMake}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-300">
                      Model *
                    </label>
                    <input
                      type="text"
                      value={form.vehicleModel}
                      onChange={(e) => updateField('vehicleModel', e.target.value)}
                      placeholder="np. Corolla Hybrid"
                      maxLength={60}
                      className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none ${
                        errors.vehicleModel
                          ? 'border-rose-500'
                          : 'border-white/15 focus:border-lime-400'
                      }`}
                    />
                    {errors.vehicleModel && (
                      <p className="text-[10px] text-rose-400">{errors.vehicleModel}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-300">
                      Rok produkcji *
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={2005}
                      max={2030}
                      value={form.vehicleYear}
                      onChange={(e) => updateField('vehicleYear', e.target.value)}
                      placeholder="2021"
                      className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs font-mono tabular-nums text-white placeholder:text-zinc-500 focus:outline-none ${
                        errors.vehicleYear
                          ? 'border-rose-500'
                          : 'border-white/15 focus:border-lime-400'
                      }`}
                    />
                    {errors.vehicleYear && (
                      <p className="text-[10px] text-rose-400">{errors.vehicleYear}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-zinc-300">
                      Nr rejestracyjny *
                    </label>
                    <input
                      type="text"
                      value={form.vehiclePlate}
                      onChange={(e) => updateField('vehiclePlate', e.target.value.toUpperCase())}
                      placeholder="WA 4821K"
                      maxLength={16}
                      className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs font-mono uppercase text-white placeholder:normal-case placeholder:font-sans placeholder:text-zinc-500 focus:outline-none ${
                        errors.vehiclePlate
                          ? 'border-rose-500'
                          : 'border-white/15 focus:border-lime-400'
                      }`}
                    />
                    {errors.vehiclePlate && (
                      <p className="text-[10px] text-rose-400">{errors.vehiclePlate}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-zinc-300">
                    Kolor nadwozia *
                  </label>
                  <input
                    type="text"
                    value={form.vehicleColor}
                    onChange={(e) => updateField('vehicleColor', e.target.value)}
                    placeholder="np. Czarny metalik / Biała perła"
                    maxLength={40}
                    className={`w-full min-h-[44px] rounded-xl bg-[#111614] border px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none ${
                      errors.vehicleColor
                        ? 'border-rose-500'
                        : 'border-white/15 focus:border-lime-400'
                    }`}
                  />
                  {errors.vehicleColor && (
                    <p className="text-[10px] text-rose-400">{errors.vehicleColor}</p>
                  )}
                </div>
              </div>
            )}

            {/* ---------------------------------------------------------------
                STEP 4: WGRYWANIE DOKUMENTÓW (PDF / JPG / PNG)
               --------------------------------------------------------------- */}
            {step === 4 && (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#111614] border border-white/10 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white font-mono tabular-nums">
                      Załączono {uploadedDraftCount} / {DRIVER_DOCUMENT_SPECS.length}
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      Akceptowane formaty: PDF, JPG, PNG (maks. 15 MB)
                    </p>
                  </div>
                  {uploadedDraftCount < DRIVER_DOCUMENT_SPECS.length && (
                    <button
                      type="button"
                      onClick={handleAttachAllMissingArchive}
                      className="min-h-[36px] px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      Załącz z akt gry
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {DRIVER_DOCUMENT_SPECS.map((spec) => {
                    const draft = draftDocs[spec.key];
                    const err = errors[spec.key];
                    return (
                      <div
                        key={spec.key}
                        className={`rounded-2xl bg-[#111614] border p-3.5 space-y-2.5 ${
                          err
                            ? 'border-rose-500/70'
                            : draft
                              ? 'border-emerald-500/40'
                              : 'border-white/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <h3 className="text-xs font-bold text-white leading-snug">
                              {spec.title}
                            </h3>
                            <p className="text-[10px] text-zinc-400 leading-snug">
                              {spec.subtitle}
                            </p>
                          </div>
                          {draft && (
                            <CheckCircle2 className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                          )}
                        </div>

                        {draft ? (
                          <div className="rounded-xl bg-[#090C0B] border border-white/10 p-2.5 flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {draft.previewDataUrl ? (
                                <img
                                  src={draft.previewDataUrl}
                                  alt={spec.title}
                                  className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                                  {draft.mimeType === 'application/pdf' ? (
                                    <FileText className="w-4 h-4" />
                                  ) : (
                                    <ImageIcon className="w-4 h-4" />
                                  )}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-[11px] font-semibold text-zinc-100 truncate">
                                  {draft.fileName}
                                </p>
                                <p className="text-[10px] font-mono tabular-nums text-zinc-400">
                                  {formatFileSizePL(draft.fileSizeBytes)} ·{' '}
                                  {draft.sourceKind === 'upload' ? 'Plik z urządzenia' : 'Akta postaci'}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setDraftDocs((prev) => {
                                  const next = { ...prev };
                                  delete next[spec.key];
                                  return next;
                                });
                              }}
                              className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                              aria-label={`Usuń ${spec.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label className="min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-dashed border-white/25 text-zinc-100 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                              <Upload className="w-3.5 h-3.5 text-lime-400 shrink-0" />
                              <span className="whitespace-nowrap">Wgraj plik</span>
                              <input
                                type="file"
                                accept={spec.accept}
                                onChange={(e) => void handleFileUploadForStep4(spec, e)}
                                className="sr-only"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleAttachArchiveSingle(spec)}
                              className="min-h-[44px] px-3 rounded-xl bg-[#090C0B] hover:bg-white/5 border border-white/15 text-zinc-300 text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <FolderCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="whitespace-nowrap">Z akt postaci</span>
                            </button>
                          </div>
                        )}

                        {err && <p className="text-[10px] text-rose-400">{err}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ---------------------------------------------------------------
                STEP 5: PODSUMOWANIE I ZGODY
               --------------------------------------------------------------- */}
            {step === 5 && (
              <div className="space-y-3.5">
                {/* Summary Card */}
                <div className="rounded-2xl bg-[#111614] border border-white/10 divide-y divide-white/10 overflow-hidden">
                  <div className="p-3.5 flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Dane kierowcy
                      </p>
                      <p className="text-xs font-bold text-white">
                        {form.firstName} {form.lastName}
                      </p>
                      <p className="text-[11px] text-zinc-400 break-all">
                        {form.email} · {form.phone}
                      </p>
                      <p className="text-[11px] text-zinc-400">Miasto: {form.city}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        scrollToTop();
                      }}
                      className="text-[11px] font-semibold text-lime-400 hover:underline shrink-0 cursor-pointer"
                    >
                      Edytuj
                    </button>
                  </div>

                  <div className="p-3.5 flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Forma współpracy
                      </p>
                      <p className="text-xs font-bold text-white">
                        {form.cooperationType === 'jdg'
                          ? 'Własna działalność gospodarcza (JDG)'
                          : 'Partner flotowy'}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {form.cooperationType === 'jdg'
                          ? form.nip
                            ? `NIP: ${form.nip}`
                            : 'NIP: do uzupełnienia później'
                          : `Partner: ${form.partnerCode}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStep(2);
                        scrollToTop();
                      }}
                      className="text-[11px] font-semibold text-lime-400 hover:underline shrink-0 cursor-pointer"
                    >
                      Edytuj
                    </button>
                  </div>

                  <div className="p-3.5 flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Pojazd
                      </p>
                      <p className="text-xs font-bold text-white">
                        {form.vehicleMake} {form.vehicleModel} ({form.vehicleYear})
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Nr rej.: <span className="font-mono text-zinc-200">{form.vehiclePlate}</span> ·{' '}
                        {form.vehicleColor}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStep(3);
                        scrollToTop();
                      }}
                      className="text-[11px] font-semibold text-lime-400 hover:underline shrink-0 cursor-pointer"
                    >
                      Edytuj
                    </button>
                  </div>

                  <div className="p-3.5 flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Dokumenty ({uploadedDraftCount}/{DRIVER_DOCUMENT_SPECS.length})
                      </p>
                      <p className="text-[11px] text-emerald-400 font-medium">
                        Wszystkie wymagane załączniki gotowe do wysłania
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStep(4);
                        scrollToTop();
                      }}
                      className="text-[11px] font-semibold text-lime-400 hover:underline shrink-0 cursor-pointer"
                    >
                      Edytuj
                    </button>
                  </div>
                </div>

                {/* Cloud Auth Status Info */}
                <div className="rounded-2xl bg-[#131C18] border border-emerald-500/25 p-3.5 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5 text-[11px]">
                    {firebaseUser ? (
                      <>
                        <p className="font-semibold text-white">
                          Konto chmurowe połączone ({firebaseUser.email})
                        </p>
                        <p className="text-zinc-400 leading-snug">
                          Zgłoszenie i status dokumentów zostaną bezpiecznie zapisane na Twoim koncie Firebase.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-white">
                          Zapis na koncie w chmurze (Firebase)
                        </p>
                        <p className="text-zinc-400 leading-snug">
                          Po kliknięciu „Wyślij zgłoszenie” otworzy się okno logowania Google, aby trwale przypisać konto kierowcy i status dokumentów.
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {/* Required Consents */}
                <div className="space-y-2.5">
                  <label
                    className={`rounded-2xl bg-[#111614] border p-3.5 flex items-start gap-3 cursor-pointer ${
                      errors.acceptedTerms ? 'border-rose-500' : 'border-white/10'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.acceptedTerms}
                      onChange={(e) => updateField('acceptedTerms', e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded accent-lime-400 shrink-0 cursor-pointer"
                    />
                    <span className="text-[11px] text-zinc-300 leading-relaxed">
                      Akceptuję{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setLegalModal('terms');
                        }}
                        className="text-lime-400 font-semibold underline underline-offset-2 cursor-pointer"
                      >
                        Regulamin świadczenia usług Uber Drive
                      </button>{' '}
                      oraz potwierdzam prawdziwość podanych danych i dokumentów. *
                    </span>
                  </label>
                  {errors.acceptedTerms && (
                    <p className="text-[10px] text-rose-400 px-1">{errors.acceptedTerms}</p>
                  )}

                  <label
                    className={`rounded-2xl bg-[#111614] border p-3.5 flex items-start gap-3 cursor-pointer ${
                      errors.acceptedRodo ? 'border-rose-500' : 'border-white/10'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.acceptedRodo}
                      onChange={(e) => updateField('acceptedRodo', e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded accent-lime-400 shrink-0 cursor-pointer"
                    />
                    <span className="text-[11px] text-zinc-300 leading-relaxed">
                      Wyrażam zgodę na przetwarzanie moich danych osobowych zgodnie z{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setLegalModal('rodo');
                        }}
                        className="text-lime-400 font-semibold underline underline-offset-2 cursor-pointer"
                      >
                        klauzulą informacyjną RODO
                      </button>{' '}
                      w celu weryfikacji dokumentów i aktywacji konta kierowcy. *
                    </span>
                  </label>
                  {errors.acceptedRodo && (
                    <p className="text-[10px] text-rose-400 px-1">{errors.acceptedRodo}</p>
                  )}
                </div>

                {cloudError && (
                  <div className="rounded-xl bg-rose-950/70 border border-rose-500/40 p-3 text-[11px] text-rose-200">
                    Nie udało się zapisać zgłoszenia w chmurze. Upewnij się, że logowanie Google zakończyło się pomyślnie i spróbuj ponownie.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            VIEW 3: POST-REGISTRATION DRIVER STATUS PANEL
           =================================================================== */}
        {effectiveView === 'status' && (
          <div className="space-y-4 pb-6">
            {!authReady || cloudLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-lime-400" />
                <p className="text-xs text-zinc-400">
                  Pobieranie statusu Twojego zgłoszenia z chmury...
                </p>
              </div>
            ) : !application && !isVerifiedCloudUser(firebaseUser) ? (
              <div className="rounded-2xl bg-[#111614] border border-white/10 p-5 text-center space-y-4">
                <div className="w-11 h-11 mx-auto rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center text-lime-400">
                  <LogIn className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-base font-bold text-white">
                    Brak wysłanego zgłoszenia
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Wypełnij szybki formularz rejestracyjny (zapisze się od razu w Twoim profilu) lub zaloguj się kontem Google, aby pobrać status z chmury.
                  </p>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setView('register');
                      scrollToTop();
                    }}
                    className="w-full min-h-[48px] rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <span>Zarejestruj się jako kierowca</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGoogleSignIn(true)}
                    disabled={authBusy}
                    className="w-full min-h-[44px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    {authBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <LogIn className="w-4 h-4" />
                    )}
                    <span>Zaloguj się przez Google (chmura)</span>
                  </button>
                </div>
              </div>
            ) : !application ? (
              <div className="rounded-2xl bg-[#111614] border border-white/10 p-5 text-center space-y-4">
                <div className="w-11 h-11 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-300">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-base font-bold text-white">
                    Brak wysłanego zgłoszenia
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Na koncie <span className="text-zinc-200">{firebaseUser?.email}</span> nie ma jeszcze aktywnej rejestracji kierowcy Uber Drive.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setView('register');
                    scrollToTop();
                  }}
                  className="w-full min-h-[48px] rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Zarejestruj się jako kierowca</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                {/* Main Application Status Banner */}
                <section
                  className={`rounded-2xl border p-4 space-y-3 ${
                    application.status === 'approved'
                      ? 'bg-emerald-950/40 border-emerald-500/40'
                      : application.status === 'action_required'
                        ? 'bg-rose-950/35 border-rose-500/40'
                        : 'bg-[#121916] border-amber-400/35'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        application.status === 'approved'
                          ? 'bg-lime-400 text-neutral-950'
                          : application.status === 'action_required'
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'bg-amber-400/15 text-amber-300'
                      }`}
                    >
                      {application.status === 'approved' ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : application.status === 'action_required' ? (
                        <AlertCircle className="w-5 h-5" />
                      ) : (
                        <Clock className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="font-mono text-[10px] text-zinc-400">
                        Zgłoszenie {application.applicationNumber} · {application.city}
                      </p>
                      <h2 className="font-display text-base font-bold text-white leading-snug">
                        {application.status === 'approved'
                          ? 'Konto kierowcy zaakceptowane'
                          : application.status === 'action_required'
                            ? 'Wymagana poprawa dokumentu'
                            : 'Zgłoszenie wysłane — trwa weryfikacja'}
                      </h2>
                      <p className="text-[11px] text-zinc-300 leading-relaxed">
                        {application.reviewNote}
                      </p>
                    </div>
                  </div>

                  {/* Progress Summary Row */}
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-zinc-400">
                      Czas weryfikacji:{' '}
                      <strong className="text-zinc-100">
                        {application.status === 'approved'
                          ? 'Zakończono'
                          : application.estimatedReviewWindow || '24–48 godz.'}
                      </strong>
                    </span>
                    <span className="font-mono font-bold tabular-nums text-lime-400">
                      {docStats.approved}/{docStats.total} OK
                    </span>
                  </div>
                </section>

                {/* Driver & Vehicle Brief */}
                <section className="rounded-2xl bg-[#111614] border border-white/10 p-3.5 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">
                      {application.firstName} {application.lastName}
                    </span>
                    <span className="text-zinc-400">
                      {application.cooperationType === 'jdg' ? 'JDG' : 'Partner flotowy'}
                    </span>
                  </div>
                  <p className="text-zinc-400">
                    Pojazd: <strong className="text-zinc-200">{application.vehicleMake} {application.vehicleModel}</strong> ({application.vehicleYear}) ·{' '}
                    <span className="font-mono text-zinc-200">{application.vehiclePlate}</span>
                  </p>
                </section>

                {/* Per-Document Verification Statuses */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between px-0.5">
                    <h3 className="font-display text-sm font-bold text-white">
                      Status dokumentów
                    </h3>
                    <span className="text-[10px] text-zinc-400">
                      Oczekuje · Zaakceptowany · Do poprawy
                    </span>
                  </div>

                  <div className="space-y-2">
                    {DRIVER_DOCUMENT_SPECS.map((spec) => {
                      const rec = activeDocs[spec.key];
                      const st = rec?.status || 'pending';
                      const isBusy = reuploadingKey === spec.key;

                      return (
                        <div
                          key={spec.key}
                          className={`rounded-2xl bg-[#111614] border p-3.5 space-y-2.5 ${
                            st === 'needs_fix'
                              ? 'border-rose-500/45'
                              : st === 'approved'
                                ? 'border-emerald-500/25'
                                : 'border-white/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-start gap-2.5 min-w-0">
                              {rec?.previewDataUrl ? (
                                <img
                                  src={rec.previewDataUrl}
                                  alt={spec.title}
                                  className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0 mt-0.5"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 shrink-0 mt-0.5">
                                  <FileText className="w-4 h-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white leading-snug">
                                  {spec.title}
                                </p>
                                <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                                  {rec
                                    ? `${rec.fileName} · ${formatFileSizePL(rec.fileSizeBytes)}`
                                    : 'Wysłano do weryfikacji'}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`text-[10px] font-bold whitespace-nowrap shrink-0 px-2 py-1 rounded-lg border ${
                                st === 'approved'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : st === 'needs_fix'
                                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                                    : 'bg-amber-400/10 text-amber-300 border-amber-400/30'
                              }`}
                            >
                              {st === 'approved'
                                ? 'Zaakceptowany'
                                : st === 'needs_fix'
                                  ? 'Do poprawy'
                                  : 'Oczekuje'}
                            </span>
                          </div>

                          {st === 'needs_fix' && (
                            <div className="rounded-xl bg-rose-950/50 border border-rose-500/30 p-3 space-y-2.5">
                              <p className="text-[11px] text-rose-200 leading-snug">
                                {rec?.rejectionReason ||
                                  'Dokument wymaga ponownego przesłania w lepszej jakości.'}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <label className="min-h-[40px] px-3 rounded-lg bg-lime-400 hover:bg-lime-300 text-neutral-950 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                                  {isBusy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5" />
                                  )}
                                  <span>Wgraj ponownie</span>
                                  <input
                                    type="file"
                                    accept={spec.accept}
                                    disabled={isBusy}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0] || null;
                                      e.target.value = '';
                                      void handleReuploadDocument(spec, f, false);
                                    }}
                                    className="sr-only"
                                  />
                                </label>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleReuploadDocument(spec, null, true)}
                                  className="min-h-[40px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  <span>Załącz czytelny skan</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Mobile App Download / Launch Section (Google Play + App Store + Open App) */}
                <section className="rounded-2xl bg-[#111614] border border-white/10 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center text-lime-400 shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-xs font-bold text-white">
                        Aplikacja mobilna Uber Drive
                      </h3>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        {application.status === 'approved'
                          ? 'Twoje konto zostało zaakceptowane. Pobierz lub otwórz aplikację Uber Drive, aby zalogować się i rozpocząć kursy.'
                          : 'Pobranie i pierwsze logowanie w aplikacji mobilnej zostanie aktywowane po zaakceptowaniu wszystkich dokumentów.'}
                      </p>
                    </div>
                  </div>

                  {application.status === 'approved' && onOpenUberApp && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onUpdateSave) {
                          const synced = syncUberPortalApprovalToSave(save, application);
                          if (synced !== save) onUpdateSave(synced);
                        }
                        onOpenUberApp();
                      }}
                      className="w-full min-h-[48px] rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors shadow-lg shadow-lime-400/15"
                    >
                      <Car className="w-4 h-4 shrink-0" />
                      <span>Otwórz aplikację Uber Drive</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={application.status !== 'approved'}
                      onClick={() => {
                        if (onUpdateSave) {
                          const synced = syncUberPortalApprovalToSave(save, application);
                          if (synced !== save) onUpdateSave(synced);
                        }
                        showToast(
                          'ok',
                          'Aplikacja Uber Drive (Android / Google Play) jest gotowa na Twoim telefonie!'
                        );
                        onOpenUberApp?.();
                      }}
                      className={`min-h-[48px] px-3 rounded-xl border flex items-center justify-center gap-2 text-left transition-colors ${
                        application.status === 'approved'
                          ? 'bg-[#090C0B] hover:bg-white/10 border-white/20 text-white cursor-pointer'
                          : 'bg-[#090C0B]/60 border-white/10 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      {application.status !== 'approved' && (
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <div className="leading-tight">
                        <div className="text-[9px] uppercase tracking-wider opacity-75">
                          Pobierz z
                        </div>
                        <div className="text-xs font-bold whitespace-nowrap">Google Play</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={application.status !== 'approved'}
                      onClick={() => {
                        if (onUpdateSave) {
                          const synced = syncUberPortalApprovalToSave(save, application);
                          if (synced !== save) onUpdateSave(synced);
                        }
                        showToast(
                          'ok',
                          'Aplikacja Uber Drive (iOS / App Store) jest gotowa na Twoim telefonie!'
                        );
                        onOpenUberApp?.();
                      }}
                      className={`min-h-[48px] px-3 rounded-xl border flex items-center justify-center gap-2 text-left transition-colors ${
                        application.status === 'approved'
                          ? 'bg-[#090C0B] hover:bg-white/10 border-white/20 text-white cursor-pointer'
                          : 'bg-[#090C0B]/60 border-white/10 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      {application.status !== 'approved' && (
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <div className="leading-tight">
                        <div className="text-[9px] uppercase tracking-wider opacity-75">
                          Pobierz w
                        </div>
                        <div className="text-xs font-bold whitespace-nowrap">App Store</div>
                      </div>
                    </button>
                  </div>
                </section>

                {/* In-Game Verification Progression Helper (only while not yet approved) */}
                {application.status !== 'approved' && (
                  <section className="rounded-2xl bg-[#0E1311] border border-white/10 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSimPanelOpen((v) => !v)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between text-left text-[11px] font-semibold text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      <span>Przyspiesz weryfikację (symulacja 24–48h w grze)</span>
                      <ChevronRight
                        className={`w-4 h-4 transition-transform ${
                          simPanelOpen ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                    {simPanelOpen && (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-white/10 space-y-2">
                        <p className="text-[10px] text-zinc-400 leading-relaxed">
                          Zamiast czekać 24–48 godzin w czasie rzeczywistym, możesz od razu zasymulować decyzję działu weryfikacji Uber Drive:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={simBusy}
                            onClick={() => void handleSimulateVerification('request_fix')}
                            className="min-h-[40px] px-3 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-amber-200 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {simBusy ? 'Aktualizowanie...' : 'Symuluj: 1 dok. do poprawy'}
                          </button>
                          <button
                            type="button"
                            disabled={simBusy}
                            onClick={() => void handleSimulateVerification('approve_all')}
                            className="min-h-[40px] px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {simBusy ? 'Aktualizowanie...' : 'Zatwierdź wszystkie dokumenty'}
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* =====================================================================
          STICKY BOTTOM WIZARD ACTION BAR (Only in 5-step registration view)
         ===================================================================== */}
      {effectiveView === 'register' && (
        <div className="px-3.5 py-2.5 bg-[#0D1210]/95 backdrop-blur-md border-t border-white/10 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrevStep}
            disabled={submitBusy}
            className="min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{step === 1 ? 'Start' : 'Wstecz'}</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-[0.99] text-neutral-950 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all"
            >
              <span>Dalej</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSubmitApplication()}
              disabled={submitBusy}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-[0.99] text-neutral-950 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all disabled:opacity-60"
            >
              {submitBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Wysyłanie...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Wyślij zgłoszenie</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* =====================================================================
          LEGAL / RODO BOTTOM SHEET MODAL
         ===================================================================== */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#111614] border border-white/15 p-4 space-y-3 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-white">
                {legalModal === 'terms'
                  ? 'Regulamin świadczenia usług Uber Drive'
                  : 'Klauzula informacyjna RODO'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-[11px] text-zinc-300 leading-relaxed space-y-2 max-h-60 overflow-y-auto pr-1">
              {legalModal === 'terms' ? (
                <>
                  <p>
                    1. Portal rejestracyjny Uber Drive służy do założenia konta kierowcy i weryfikacji dokumentów wymaganych prawem przed rozpoczęciem przewozu osób.
                  </p>
                  <p>
                    2. Kierowca zobowiązuje się do posiadania ważnego prawa jazdy kat. B, aktualnego zaświadczenia o niekaralności (KRK), badań lekarskich i psychologicznych oraz pojazdu z wpisem TAXI i ważnym OC.
                  </p>
                  <p>
                    3. Aktywacja konta w aplikacji mobilnej Uber Drive następuje wyłącznie po pozytywnej weryfikacji wszystkich wymaganych dokumentów.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Administratorem danych osobowych przetwarzanych w procesie rejestracji kierowców jest Uber Drive Polska.
                  </p>
                  <p>
                    Dane osobowe, informacje o pojeździe oraz załączone dokumenty są przetwarzane wyłącznie w celu weryfikacji uprawnień kierowcy, zawarcia współpracy (JDG lub Partner flotowy) oraz aktywacji konta w aplikacji.
                  </p>
                  <p>
                    Przysługuje Ci prawo dostępu do danych, ich sprostowania, usunięcia oraz ograniczenia przetwarzania.
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="w-full min-h-[44px] rounded-xl bg-lime-400 hover:bg-lime-300 text-neutral-950 font-bold text-xs cursor-pointer"
            >
              Rozumiem
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const PhoneUberDrivePortal: React.FC<PhoneUberDrivePortalProps> = (props) => (
  <UberDriveErrorBoundary>
    <PhoneUberDrivePortalInner {...props} />
  </UberDriveErrorBoundary>
);
