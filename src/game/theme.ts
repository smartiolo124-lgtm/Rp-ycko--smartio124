export type ThemeId = 'slate' | 'light' | 'gray' | 'dark' | 'emerald';

const THEME_STORAGE_KEY = 'kapital_zycia_theme_v2';

export interface ThemeOption {
  id: ThemeId;
  label: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'slate', label: 'Granat' },
  { id: 'light', label: 'Jasny' },
  { id: 'gray', label: 'Szary' },
  { id: 'dark', label: 'Czarny' },
  { id: 'emerald', label: 'Szmaragd' },
];

export function loadSavedTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (
      raw === 'slate' ||
      raw === 'light' ||
      raw === 'gray' ||
      raw === 'dark' ||
      raw === 'emerald'
    ) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'slate';
}

export function applyThemeToDocument(theme: ThemeId): void {
  const root = document.documentElement;
  root.classList.remove('dark', 'theme-slate', 'theme-gray', 'theme-dark', 'theme-emerald');
  if (theme === 'slate') {
    root.classList.add('dark', 'theme-slate');
  } else if (theme === 'gray') {
    root.classList.add('dark', 'theme-gray');
  } else if (theme === 'dark') {
    root.classList.add('dark', 'theme-dark');
  } else if (theme === 'emerald') {
    root.classList.add('dark', 'theme-emerald');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
}
