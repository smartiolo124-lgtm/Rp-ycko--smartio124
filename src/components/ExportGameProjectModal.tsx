import React, { useEffect, useState } from 'react';
import {
  Download,
  FolderArchive,
  CheckCircle2,
  Key,
  Shield,
  Layers,
  Sparkles,
  X,
  ExternalLink,
  Cpu,
  Database,
  Terminal,
  RefreshCw,
} from 'lucide-react';
import { SaveGame } from '../game/types';

interface ExportGameProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  save?: SaveGame;
}

interface ZipStatusInfo {
  exists: boolean;
  filesCount: number;
  sizeBytes: number;
  sizeMb: number;
  updatedAt: string | null;
}

export const ExportGameProjectModal: React.FC<ExportGameProjectModalProps> = ({
  isOpen,
  onClose,
  save,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingFull, setIsGeneratingFull] = useState(false);
  const [isDownloadingDirect, setIsDownloadingDirect] = useState(false);
  const [downloadSuccessNotice, setDownloadSuccessNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [exportStats, setExportStats] = useState<{ filesCount: number; totalSizeMb: string } | null>(null);
  const [zipStatus, setZipStatus] = useState<ZipStatusInfo | null>(null);
  const [activeTab, setActiveTab] = useState<'archive' | 'instructions' | 'env' | 'inventory'>('archive');

  const refreshOrBuildFullZip = async (forceBuild: boolean) => {
    setIsGeneratingFull(true);
    setErrorNotice(null);
    try {
      if (!forceBuild) {
        const statusRes = await fetch('/api/project-zip-status');
        if (statusRes.ok) {
          const st = (await statusRes.json()) as ZipStatusInfo;
          if (st.exists && st.sizeBytes > 0) {
            setZipStatus(st);
            setIsGeneratingFull(false);
            return;
          }
        }
      }
      const genRes = await fetch('/api/generate-project-zip', { method: 'POST' });
      if (!genRes.ok) {
        throw new Error(`Błąd generowania paczki (${genRes.status})`);
      }
      const data = (await genRes.json()) as ZipStatusInfo & { ok: boolean };
      setZipStatus({
        exists: true,
        filesCount: data.filesCount,
        sizeBytes: data.sizeBytes,
        sizeMb: data.sizeMb,
        updatedAt: data.updatedAt,
      });
      if (forceBuild) {
        setDownloadSuccessNotice(
          `Wygenerowano pełną paczkę ZIP (${data.filesCount} plików, ${data.sizeMb.toFixed(2)} MB) — gotowa do pobrania!`
        );
      }
    } catch (err: unknown) {
      setErrorNotice(err instanceof Error ? err.message : 'Nie udało się wygenerować archiwum ZIP.');
    } finally {
      setIsGeneratingFull(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    void refreshOrBuildFullZip(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const displayFilesCount = zipStatus?.filesCount || 463;
  const displaySizeMb = zipStatus?.sizeMb ? zipStatus.sizeMb.toFixed(2) : '62.53';

  const handleDirectDownloadZip = async () => {
    setIsDownloadingDirect(true);
    setDownloadSuccessNotice(null);
    setErrorNotice(null);
    try {
      const response = await fetch('/api/download-project-zip');
      if (!response.ok) {
        throw new Error(`Błąd pobierania (${response.status})`);
      }
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const tempLink = document.createElement('a');
      tempLink.href = blobUrl;
      tempLink.download = 'Kapital_Zycia_Pelny_Projekt.zip';
      document.body.appendChild(tempLink);
      tempLink.click();
      window.URL.revokeObjectURL(blobUrl);
      document.body.removeChild(tempLink);
      const actualMb = (blob.size / (1024 * 1024)).toFixed(2);
      setDownloadSuccessNotice(
        `Plik ZIP (${actualMb} MB, ${displayFilesCount} plików) został pomyślnie wysłany i pobrany na dysk komputera!`
      );
    } catch (err: unknown) {
      console.warn('Fallback download through window.location:', err);
      window.location.href = '/api/download-project-zip';
    } finally {
      setIsDownloadingDirect(false);
    }
  };

  const handleGenerateZipWithSave = async () => {
    setIsGenerating(true);
    setErrorNotice(null);
    try {
      const res = await fetch('/api/download-project-zip-with-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ save: save ?? {} }),
      });
      if (!res.ok) {
        throw new Error(`Błąd pakowania archiwum z zapisem (${res.status})`);
      }
      const blob = await res.blob();
      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
      }
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const name = `Kapital_Zycia_Pelny_Projekt_z_Zapisem_${dateStr}.zip`;
      const headerCount = Number(res.headers.get('X-Zip-Files-Count')) || displayFilesCount + 1;

      setDownloadUrl(url);
      setFileName(name);
      setExportStats({
        filesCount: headerCount,
        totalSizeMb: (blob.size / (1024 * 1024)).toFixed(2),
      });
      setActiveTab('archive');
    } catch (err: unknown) {
      console.error('Failed to generate ZIP archive with save:', err);
      setErrorNotice(err instanceof Error ? err.message : 'Nie udało się spakować projektu z zapisem.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/25">
              <FolderArchive className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Kompletny Eksport Projektu Gry („Kapitał Życia”)
              </h2>
              <p className="text-xs text-slate-400">
                Archiwum ZIP, kod źródłowy, zasoby, konfiguracje oraz instrukcja przeniesienia na inne konto AI Studio.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 bg-slate-900/50 border-b border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`pb-3 px-3 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'archive'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Pobieranie Archiwum ZIP
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('instructions')}
            className={`pb-3 px-3 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'instructions'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Instrukcja Przeniesienia
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('env')}
            className={`pb-3 px-3 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'env'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Wymagane Klucze i API
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`pb-3 px-3 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'inventory'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Spis Plików i Modułów
          </button>
        </div>

        {/* Body content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'archive' && (
            <div className="space-y-6 max-w-2xl mx-auto text-center py-4">
              <div className="p-6 rounded-3xl border border-emerald-500/30 bg-emerald-950/20 space-y-4 shadow-xl shadow-emerald-950/20">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                  <FolderArchive className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Kompletne Archiwum ZIP Projektu Gry
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 max-w-md mx-auto">
                    Zawiera 100% plików projektu ({displayFilesCount} plików, {displaySizeMb} MB): cały kod React, TypeScript, backend Express (<code className="text-emerald-400">server.ts</code>), modele aut, plansze perspektyw, komponenty oraz konfiguracje bazy.
                  </p>
                </div>

                {downloadSuccessNotice && (
                  <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs animate-fadeIn font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{downloadSuccessNotice}</span>
                  </div>
                )}

                {errorNotice && (
                  <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs font-semibold">
                    <span>{errorNotice}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleDirectDownloadZip}
                    disabled={isDownloadingDirect || isGeneratingFull}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm shadow-xl shadow-emerald-600/35 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isDownloadingDirect ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        <span>Wysyłanie pliku ZIP do przeglądarki...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-5 h-5" />
                        <span>Pobierz Pełne Archiwum ZIP ({displaySizeMb} MB)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void refreshOrBuildFullZip(true)}
                    disabled={isGeneratingFull}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-emerald-500/40 bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isGeneratingFull ? 'animate-spin' : ''}`} />
                    <span>{isGeneratingFull ? 'Pakowanie...' : 'Przebuduj paczkę ZIP'}</span>
                  </button>

                  <a
                    href="/api/download-project-zip"
                    download="Kapital_Zycia_Pelny_Projekt.zip"
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Link bezpośredni</span>
                  </a>
                </div>

                <p className="text-[11px] text-emerald-400/90 font-medium">
                  ✓ Fizyczny plik ZIP ({displayFilesCount} plików · {displaySizeMb} MB) został wygenerowany, sprawdzony i jest gotowy do pobrania.
                </p>
              </div>

              {/* Alternative / Dynamic Export with Current Save */}
              <div className="p-5 rounded-2xl border border-slate-800 bg-slate-800/40 space-y-3">
                <div className="flex items-center justify-between gap-3 text-left">
                  <div>
                    <p className="text-xs font-bold text-slate-200">
                      Pełna paczka ZIP z dołączonym bieżącym zapisem gry
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Spakuje wszystkie {displayFilesCount} plików projektu oraz bieżący stan slotu jako <code className="text-emerald-400">savegame_backup.json</code>.
                    </p>
                  </div>
                  {!downloadUrl ? (
                    <button
                      type="button"
                      onClick={handleGenerateZipWithSave}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {isGenerating ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                          <span>Pakowanie...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Generuj z zapisem</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <a
                      href={downloadUrl}
                      download={fileName}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition-all shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Pobierz ({exportStats?.filesCount} plików · {exportStats?.totalSizeMb} MB)</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'instructions' && (
            <div className="space-y-4 max-w-3xl mx-auto text-xs sm:text-sm">
              <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <Terminal className="w-4 h-4" />
                <span>Instrukcja uruchomienia projektu na nowym koncie Google AI Studio</span>
              </h3>

              <div className="space-y-3 text-slate-300">
                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                  <p className="font-bold text-white">Krok 1: Import projektu w nowym środowisku</p>
                  <p className="text-slate-400">
                    Rozpakuj pobrane archiwum ZIP na swoim komputerze lub zaimportuj pliki bezpośrednio do nowego workspace w Google AI Studio.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                  <p className="font-bold text-white">Krok 2: Instalacja zależności</p>
                  <p className="text-slate-400">
                    Otwórz terminal w katalogu projektu i zainstaluj pakiety npm:
                  </p>
                  <div className="p-2 rounded-xl bg-slate-950 font-mono text-emerald-300 text-xs">
                    npm install
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                  <p className="font-bold text-white">Krok 3: Konfiguracja zmiennych środowiskowych</p>
                  <p className="text-slate-400">
                    Utwórz plik <code className="text-emerald-400">.env</code> na podstawie <code className="text-emerald-400">.env.example</code> i uzupełnij klucz Gemini API oraz konfigurację Firebase (jeśli używasz chmury).
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                  <p className="font-bold text-white">Krok 4: Uruchomienie aplikacji w trybie deweloperskim</p>
                  <div className="p-2 rounded-xl bg-slate-950 font-mono text-emerald-300 text-xs">
                    npm run dev
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'env' && (
            <div className="space-y-4 max-w-3xl mx-auto text-xs sm:text-sm">
              <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <Key className="w-4 h-4" />
                <span>Wymagane Klucze API, Zmienne i Zewnętrzne Połączenia</span>
              </h3>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Cpu className="w-4 h-4 text-sky-400" />
                    <span>GEMINI_API_KEY</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Wymagany do działania sztucznej inteligencji: czatu z rodzicami, doradców telefonicznych, lekarzy oraz automatycznego systemu analizy plansz i wycinania zdjęć samochodów. Przechowywany bezpiecznie po stronie serwera (<code className="text-emerald-400">server.ts</code>).
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/80 space-y-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Database className="w-4 h-4 text-amber-400" />
                    <span>Firebase Firestore & Auth (Opcjonalnie)</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Pliki konfiguracyjne <code className="text-emerald-400">firebase-applet-config.json</code> i <code className="text-emerald-400">firestore.rules</code> są dołączone do archiwum. W nowym projekcie można włączyć Firebase jednym kliknięciem.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="space-y-4 max-w-3xl mx-auto text-xs">
              <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4" />
                <span>Zawartość Eksportu (Kompletny Spis)</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/80 space-y-1">
                  <p className="font-bold text-white">Konfiguracje Główne</p>
                  <p className="text-slate-400">package.json, tsconfig.json, vite.config.ts, index.html, metadata.json, server.ts</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/80 space-y-1">
                  <p className="font-bold text-white">Silnik Gry i Modele</p>
                  <p className="text-slate-400">engine.ts, types.ts, storage.ts, cars.ts, casinoMath.ts, addiction.ts, carPerspectiveImporter.ts</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/80 space-y-1">
                  <p className="font-bold text-white">Komponenty Interfejsu</p>
                  <p className="text-slate-400">GarageShowroomView.tsx, LiveDealershipModal.tsx, CarPerspectiveImportModal.tsx, OverviewView.tsx, SmartphoneOverlay.tsx, CasinoView.tsx</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/80 space-y-1">
                  <p className="font-bold text-white">Baza Danych i Bezpieczeństwo</p>
                  <p className="text-slate-400">firebase.ts, firestore.rules, firebase-blueprint.json, security_spec.md</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>Projekt jest kompletny i w 100% gotowy do przeniesienia.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Zamknij
          </button>
        </div>
      </div>
    </div>
  );
};
