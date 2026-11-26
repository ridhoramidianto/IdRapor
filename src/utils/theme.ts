import { ThemeMode } from '../types/rapor';

export const THEME_STORAGE_KEY = 'idrapor_theme_mode_v1';

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function hasStoredThemeMode(): boolean {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return isValidThemeMode(raw);
  } catch {
    return false;
  }
}

export function loadStoredThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    return isValidThemeMode(raw) ? raw : 'light';
  } catch {
    return 'light';
  }
}

export function saveStoredThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

export function resolveIsDarkMode(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export function applyThemeToDocument(mode: ThemeMode): 'light' | 'dark' {
  const isDark = resolveIsDarkMode(mode);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    root.dataset.themeMode = mode;
  }
  return isDark ? 'dark' : 'light';
}
