import { useSyncExternalStore } from 'react';
import { THEME_CHANGE_EVENT, type ResolvedTheme, readDocumentTheme } from '@/utils/theme';

const subscribeTheme = (onChange: () => void) => {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, onChange);
};

const subscribeMotion = (onChange: () => void) => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}


export interface ChartThemeState {
  theme: ResolvedTheme;
  isDark: boolean;
  prefersReducedMotion: boolean;
}

/**
 * Keeps ECharts option builders synchronized with Light/Dark theme switches
 * and OS reduced-motion preferences.
 */
export function useChartTheme(): ChartThemeState {
  // const [theme, setTheme] = useState<ResolvedTheme>(readDocumentTheme);
  // const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(readReducedMotion);

  // useEffect(() => {
  //   const onThemeChange = (e: Event) => {
  //     const resolved = (e as CustomEvent<{ resolved?: ResolvedTheme }>).detail?.resolved;
  //     setTheme(resolved === 'dark' || resolved === 'light' ? resolved : readDocumentTheme());
  //   };

  //   window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);
  //   return () => window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
  // }, []);

  // useEffect(() => {
  //   if (typeof window === 'undefined' || !window.matchMedia) return;
  //   const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  //   const onChange = (ev: MediaQueryListEvent) => setPrefersReducedMotion(ev.matches);
  //   mq.addEventListener('change', onChange);
  //   return () => mq.removeEventListener('change', onChange);
  // }, []);

  const theme = useSyncExternalStore(subscribeTheme, readDocumentTheme);
  const prefersReducedMotion = useSyncExternalStore(subscribeMotion, readReducedMotion);

  return {
    theme,
    isDark: theme === 'dark',
    prefersReducedMotion,
  };
}

export default useChartTheme;
