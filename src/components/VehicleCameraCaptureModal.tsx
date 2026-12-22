import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, SwitchCamera, Upload, X } from 'lucide-react';

interface VehicleCameraCaptureModalProps {
  slot: 'cockpit' | 'top_down';
  carLabel: string;
  onCaptureFile: (file: File) => void;
  onClose: () => void;
}

export const VehicleCameraCaptureModal: React.FC<VehicleCameraCaptureModalProps> = ({
  slot,
  carLabel,
  onCaptureFile,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [restartToken, setRestartToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const stopCurrentStream = () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
    };

    const startCamera = async () => {
      stopCurrentStream();
      setCameraReady(false);
      setCameraError(null);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraError(
          'Przeglądarka nie udostępnia podglądu aparatu na żywo. Użyj przycisku aparatu systemowego poniżej.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }

        streamRef.current = stream;
        const vid = videoRef.current;
        if (vid) {
          vid.srcObject = stream;
          await vid.play().catch(() => undefined);
          if (!cancelled) setCameraReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Brak dostępu do kamery lub kamera niedostępna. Możesz użyć aparatu systemowego / pliku z urządzenia.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCurrentStream();
    };
  }, [facingMode, restartToken]);

  const handleTakeSnapshot = () => {
    const vid = videoRef.current;
    if (!vid || !cameraReady || vid.videoWidth <= 0 || vid.videoHeight <= 0) return;

    setCapturing(true);
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCapturing(false);
      return;
    }

    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);

    const emitFile = (blob: Blob | null) => {
      setCapturing(false);
      if (!blob) return;
      const ext = blob.type.includes('webp') ? 'webp' : 'jpg';
      const fileName = `${slot === 'cockpit' ? 'kokpit' : 'widok_2d_gora'}_${Date.now()}.${ext}`;
      const file = new File([blob], fileName, {
        type: blob.type || 'image/jpeg',
      });
      onCaptureFile(file);
    };

    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.size > 0) {
          emitFile(webpBlob);
          return;
        }
        canvas.toBlob((jpgBlob) => emitFile(jpgBlob), 'image/jpeg', 0.9);
      },
      'image/webp',
      0.9
    );
  };

  const slotTitle = slot === 'cockpit' ? 'Zdjęcie kokpitu (wnętrze)' : 'Zdjęcie 2D z góry';
  const slotHint =
    slot === 'cockpit'
      ? 'Ustaw aparat z perspektywy kierowcy (kierownica, zegary i deska).'
      : 'Ustaw aparat prostopadle nad dachem auta (rzut 2D z góry).';

  return (
    <div
      className="fixed inset-0 z-[1300] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={slotTitle}
    >
      <div className="w-full max-w-lg rounded-2xl border border-sky-500/45 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              📸 {slotTitle}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{carLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij aparat"
            className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-3">
          <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraReady ? 'opacity-100' : 'opacity-0'}`}
            />

            {/* Alignment overlay guide */}
            {cameraReady && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {slot === 'cockpit' ? (
                  <div className="w-4/5 h-3/4 rounded-xl border-2 border-dashed border-amber-300/65 flex items-end justify-center pb-2">
                    <span className="rounded bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      Kierownica + deska rozdzielcza
                    </span>
                  </div>
                ) : (
                  <div className="w-1/2 h-4/5 rounded-2xl border-2 border-dashed border-sky-300/75 flex items-center justify-center">
                    <span className="rounded bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                      Rzut auta z góry 2D
                    </span>
                  </div>
                )}
              </div>
            )}

            {!cameraReady && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                <Camera className="w-7 h-7 animate-pulse text-sky-400" />
                <span>Uruchamianie aparatu...</span>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
                <Camera className="w-8 h-8 text-amber-400 opacity-80" />
                <p className="text-xs text-slate-300 leading-snug max-w-xs">{cameraError}</p>
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-400 leading-snug">{slotHint}</p>

          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onCaptureFile(file);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
              className="min-h-[40px] px-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <SwitchCamera className="w-4 h-4" />
              Zmień kamerę
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="min-h-[40px] px-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Aparat systemowy
              </button>

              {cameraError ? (
                <button
                  type="button"
                  onClick={() => setRestartToken((v) => v + 1)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  Ponów
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!cameraReady || capturing}
                  onClick={handleTakeSnapshot}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {capturing ? 'Zapisywanie...' : 'Zrób zdjęcie'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
