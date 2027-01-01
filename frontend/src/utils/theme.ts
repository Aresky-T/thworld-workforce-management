export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'app-theme';
export const THEME_CHANGE_EVENT = 'wfm-theme-change';

function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (isValidThemeMode(storedTheme)) return storedTheme;
  window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
  return 'light';
}

export function readDocumentTheme(): ResolvedTheme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function applyThemeToDocument(mode: ThemeMode, persist = true): ResolvedTheme {
  const resolved = resolveTheme(mode);

  if (typeof window !== 'undefined') {
    if (persist) {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    }

    const root = document.documentElement;
    root.setAttribute('data-theme', resolved);
    root.style.colorScheme = resolved;

    // Clean up any legacy body theme classes from prior CSS architecture
    if (document.body) {
      document.body.classList.remove('light-theme', 'dark-theme');
      document.body.setAttribute('data-theme', resolved);
    }

    window.dispatchEvent(
      new CustomEvent(THEME_CHANGE_EVENT, { detail: { mode, resolved } })
    );
  }

  return resolved;
}

export function initThemeSync(): () => void {
  if (typeof window === 'undefined') return () => {};

  // Sync immediately on SPA boot / HMR
  applyThemeToDocument(getStoredTheme(), false);

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handleMediaChange = () => {
    if (getStoredTheme() === 'system') {
      applyThemeToDocument('system', false);
    }
  };

  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) {
      const next = isValidThemeMode(e.newValue) ? e.newValue : 'light';
      applyThemeToDocument(next, false);
    }
  };

  mediaQuery.addEventListener('change', handleMediaChange);
  window.addEventListener('storage', handleStorageChange);

  return () => {
    mediaQuery.removeEventListener('change', handleMediaChange);
    window.removeEventListener('storage', handleStorageChange);
  };
}
