export interface PhoneWallpaperOption {
  id: string;
  label: string;
  subtitle: string;
  isLight: boolean;
  imageUrl?: string;
  gradientCss?: string;
}

export const PHONE_WALLPAPERS: PhoneWallpaperOption[] = [
  {
    id: 'preset:night_city',
    label: 'Nocne miasto',
    subtitle: 'Ciemny minimalizm',
    isLight: false,
    imageUrl: '/assets/aistudio/IMG_933a8e4d-f2dd-4c4f-a460-a78f6d42140e_42584fc0.jpg',
    gradientCss: 'linear-gradient(180deg, #090d16 0%, #111827 55%, #05070c 100%)',
  },
  {
    id: 'preset:sports_car',
    label: 'Sportowe auto',
    subtitle: 'Zachód słońca na drodze',
    isLight: false,
    imageUrl: '/assets/aistudio/IMG_09203fe6-7276-4cca-9eb0-ab97ffbe20b0_6d7ba3df.jpg',
  },
  {
    id: 'preset:gold_finance',
    label: 'Złoto i finanse',
    subtitle: 'Dark Gold / Kapitał',
    isLight: false,
    imageUrl: '/assets/aistudio/IMG_f55707d1-73fa-4f35-82f1-a91167e3a446_7097644f.jpg',
  },
  {
    id: 'preset:forest_night',
    label: 'Leśna polana nocą',
    subtitle: 'Głęboka zieleń nocy',
    isLight: false,
    gradientCss:
      'radial-gradient(circle at 25% 20%, rgba(16, 185, 129, 0.24), transparent 52%), radial-gradient(circle at 80% 78%, rgba(6, 95, 70, 0.35), transparent 55%), linear-gradient(170deg, #03130f 0%, #062119 48%, #020a08 100%)',
  },
  {
    id: 'preset:blue_violet',
    label: 'Niebiesko-fioletowy',
    subtitle: 'Domyślny gradient OS',
    isLight: false,
    gradientCss:
      'radial-gradient(circle at 18% 15%, rgba(56, 189, 248, 0.32), transparent 50%), radial-gradient(circle at 82% 76%, rgba(139, 92, 246, 0.36), transparent 52%), linear-gradient(160deg, #0f172a 0%, #1e1b4b 52%, #0b1120 100%)',
  },
  {
    id: 'preset:light_minimal',
    label: 'Jasny minimalizm',
    subtitle: 'Light / Biel i błękit',
    isLight: true,
    gradientCss:
      'radial-gradient(circle at 20% 15%, rgba(56, 189, 248, 0.18), transparent 48%), radial-gradient(circle at 85% 85%, rgba(99, 102, 241, 0.14), transparent 50%), linear-gradient(165deg, #f8fafc 0%, #e2e8f0 52%, #f1f5f9 100%)',
  },
  {
    id: 'preset:audi_autumn',
    label: 'Audi RS6 Jesień',
    subtitle: 'Kolekcja Motoryzacja HD',
    isLight: false,
    imageUrl: '/assets/aistudio/IMG_0e9b5021-2c81-4b75-9f6f-aad32e1f455d_ba8299ec.jpg',
  },
  {
    id: 'preset:lambo_smoke',
    label: 'Lambo Neon Smoke',
    subtitle: 'Kolekcja Supercar HD',
    isLight: false,
    imageUrl: '/assets/aistudio/IMG_bb3b105a-8e4c-4b3e-a4f5-c0c1e82d2f55_ae4d71f4.jpg',
  },
  {
    id: 'preset:lake_morning',
    label: 'Pomost o poranku',
    subtitle: 'Kolekcja Natura HD',
    isLight: false,
    imageUrl: '/assets/aistudio/IMG_c891a9f1-d979-483c-88d3-ddf2bbfa96df_4dddd40e.jpg',
  },
  {
    id: 'preset:wolfie_cash',
    label: 'Wolfie 100$ Mono',
    subtitle: 'Kolekcja Wall Street',
    isLight: false,
    imageUrl: '/assets/aistudio/IMG_642cbc40-6ca1-47aa-b5bf-110396714038_670f66ab.jpg',
  },
];

export interface ResolvedPhoneWallpaper {
  value: string;
  label: string;
  isLight: boolean;
  isCustom: boolean;
  imageUrl?: string;
  gradientCss?: string;
}

export function resolvePhoneWallpaper(raw?: string): ResolvedPhoneWallpaper {
  if (raw && raw.startsWith('data:image/')) {
    return {
      value: raw,
      label: 'Własne zdjęcie z urządzenia',
      isLight: false,
      isCustom: true,
      imageUrl: raw,
    };
  }
  const matched = PHONE_WALLPAPERS.find((w) => w.id === raw) ?? PHONE_WALLPAPERS[4];
  return {
    value: matched.id,
    label: matched.label,
    isLight: matched.isLight,
    isCustom: false,
    imageUrl: matched.imageUrl,
    gradientCss: matched.gradientCss,
  };
}

export async function compressWallpaperImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Wybierz prawidłowy plik graficzny (JPG, PNG, WEBP).');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Nie udało się odczytać pliku.'));
    };
    reader.onerror = () => reject(new Error('Błąd odczytu wybranego zdjęcia.'));
    reader.readAsDataURL(file);
  });

  // Resize cleanly so custom wallpapers fit safely in localStorage & JSON export
  return new Promise<string>((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const maxDim = 720;
      let width = img.naturalWidth || maxDim;
      let height = img.naturalHeight || maxDim;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
