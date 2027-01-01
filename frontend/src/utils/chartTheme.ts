import type { TooltipComponentOption } from 'echarts/components';
import type { ResolvedTheme } from '@/utils/theme';

export const CHART_SERIES_TOKEN_COUNT = 12;

export function resolveCssToken(tokenName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim();
  return val || fallback;
}

export interface ChartThemePalette {
  isDark: boolean;
  text: string;
  textMuted: string;
  surface: string;
  surfaceSubtle: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  gridLine: string;
  axisLine: string;
  primary: string;
  primarySoft: string;
  primaryBorder: string;
  success: string;
  successText: string;
  successSoft: string;
  successBorder: string;
  warning: string;
  warningText: string;
  warningSoft: string;
  warningBorder: string;
  danger: string;
  dangerText: string;
  dangerSoft: string;
  dangerBorder: string;
  secondary: string;
  zoomBg: string;
  zoomFiller: string;
  series: string[];
}

const LIGHT_SERIES_FALLBACKS = [
  '#4F46E5', '#059669', '#D97706', '#E11D48', '#0284C7', '#7C3AED',
  '#0D9488', '#EA580C', '#2563EB', '#C026D3', '#65A30D', '#475569',
];

const DARK_SERIES_FALLBACKS = [
  '#818CF8', '#34D399', '#FBBF24', '#FB7185', '#38BDF8', '#A78BFA',
  '#2DD4BF', '#FB923C', '#60A5FA', '#E879F9', '#A3E635', '#CBD5E1',
];

/**
 * Resolves all semantic and categorical chart colors from `tokens.css`
 * for the active Light/Dark theme.
 */
export function getChartThemePalette(theme: ResolvedTheme | string): ChartThemePalette {
  const isDark = theme === 'dark';
  const fallbacks = isDark ? DARK_SERIES_FALLBACKS : LIGHT_SERIES_FALLBACKS;
  const series = Array.from({ length: CHART_SERIES_TOKEN_COUNT }, (_, idx) =>
    resolveCssToken(`--chart-series-${idx + 1}`, fallbacks[idx])
  );

  return {
    isDark,
    text: resolveCssToken('--color-text', isDark ? '#F8FAFC' : '#0F172A'),
    textMuted: resolveCssToken('--color-text-muted', isDark ? '#94A3B8' : '#475569'),
    surface: resolveCssToken('--color-surface', isDark ? '#1E293B' : '#FFFFFF'),
    surfaceSubtle: resolveCssToken('--color-surface-subtle', isDark ? '#162033' : '#F1F5F9'),
    surfaceElevated: resolveCssToken('--color-surface-elevated', isDark ? '#263449' : '#FFFFFF'),
    border: resolveCssToken('--color-border', isDark ? 'rgba(148,163,184,0.20)' : '#E2E8F0'),
    borderStrong: resolveCssToken(
      '--color-border-strong',
      isDark ? 'rgba(148,163,184,0.34)' : '#CBD5E1'
    ),
    gridLine: resolveCssToken(
      '--chart-grid-line',
      isDark ? 'rgba(148,163,184,0.16)' : 'rgba(148,163,184,0.28)'
    ),
    axisLine: resolveCssToken('--chart-axis-line', isDark ? '#475569' : '#CBD5E1'),
    primary: resolveCssToken('--chart-series-1', isDark ? '#818CF8' : '#4F46E5'),
    primarySoft: resolveCssToken(
      '--color-primary-soft',
      isDark ? 'rgba(99,102,241,0.18)' : 'rgba(79,70,229,0.08)'
    ),
    primaryBorder: resolveCssToken(
      '--color-primary-border',
      isDark ? 'rgba(129,140,248,0.36)' : 'rgba(79,70,229,0.24)'
    ),
    success: resolveCssToken('--color-success', isDark ? '#10B981' : '#059669'),
    successText: resolveCssToken('--color-success-text', isDark ? '#34D399' : '#047857'),
    successSoft: resolveCssToken(
      '--color-success-soft',
      isDark ? 'rgba(16,185,129,0.16)' : 'rgba(5,150,105,0.10)'
    ),
    successBorder: resolveCssToken(
      '--color-success-border',
      isDark ? 'rgba(52,211,153,0.30)' : 'rgba(5,150,105,0.28)'
    ),
    warning: resolveCssToken('--color-warning', '#F59E0B'),
    warningText: resolveCssToken('--color-warning-text', isDark ? '#FBBF24' : '#92400E'),
    warningSoft: resolveCssToken(
      '--color-warning-soft',
      isDark ? 'rgba(245,158,11,0.16)' : 'rgba(245,158,11,0.12)'
    ),
    warningBorder: resolveCssToken(
      '--color-warning-border',
      isDark ? 'rgba(251,191,36,0.30)' : 'rgba(217,119,6,0.32)'
    ),
    danger: resolveCssToken('--color-destructive', '#DC2626'),
    dangerText: resolveCssToken('--color-destructive-text', isDark ? '#F87171' : '#B91C1C'),
    dangerSoft: resolveCssToken(
      '--color-destructive-soft',
      isDark ? 'rgba(220,38,38,0.18)' : 'rgba(220,38,38,0.10)'
    ),
    dangerBorder: resolveCssToken(
      '--color-destructive-border',
      isDark ? 'rgba(248,113,113,0.32)' : 'rgba(220,38,38,0.28)'
    ),
    secondary: resolveCssToken('--color-secondary', isDark ? '#94A3B8' : '#64748B'),
    zoomBg: isDark ? 'rgba(15,23,42,0.35)' : 'rgba(241,245,249,0.8)',
    zoomFiller: isDark ? 'rgba(129,140,248,0.22)' : 'rgba(79,70,229,0.14)',
    series,
  };
}

export function buildBaseTooltip(
  palette: ChartThemePalette,
  trigger: 'item' | 'axis' = 'item'
): TooltipComponentOption {
  return {
    trigger,
    confine: true,
    backgroundColor: palette.surfaceElevated,
    borderColor: palette.borderStrong,
    borderWidth: 1,
    padding: [8, 12],
    textStyle: {
      color: palette.text,
      fontSize: 12,
      fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    },
  };
}

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
