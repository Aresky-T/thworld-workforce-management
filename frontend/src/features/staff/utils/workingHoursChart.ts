import type { WfmChartOption } from '@/components/common/EChartBox';
import type { MonthlyWorkingHoursItem, WeeklyWorkingHoursItem } from '@/types/schedule.types';
import type { ContractInfo, StaffDetails } from '@/types/staff.types';
import {
  CHART_SERIES_TOKEN_COUNT,
  getChartThemePalette,
  resolveCssToken,
} from '@/utils/chartTheme';

export type ChartGranularity = 'month' | 'quarter_month' | 'iso_week';

export { CHART_SERIES_TOKEN_COUNT, resolveCssToken };
export const MAX_COMPARISON_YEARS = 8;
export const WEEKS_PER_MONTH_FACTOR = 4.33;

export interface ContractHoursBand {
  minHours: number;
  maxHours: number;
  contractNumber?: string;
  contractType?: string;
  isMonthlyEstimate: boolean;
}

/** Picks the latest ACTIVE contract with valid weekly hour bounds, scaled by granularity. */
export function resolveActiveContractBand(
  staffDetails: StaffDetails | null,
  granularity: ChartGranularity
): ContractHoursBand | null {
  const contracts = staffDetails?.contracts ?? [];
  if (contracts.length === 0) return null;

  const isActive = (c: ContractInfo) =>
    c.contractStatus === 'A' || c.contractStatus === 'ACTIVE';

  const chosen = contracts
    .filter((c) => isActive(c) && (Number(c.minHoursPerWeek) > 0 || Number(c.maxHoursPerWeek) > 0))
    .sort((a, b) => (b.effectiveFrom || '').localeCompare(a.effectiveFrom || ''))[0];

  if (!chosen) return null;

  const rawMin = Math.max(0, Number(chosen.minHoursPerWeek) || 0);
  const rawMax = Math.max(rawMin, Number(chosen.maxHoursPerWeek) || rawMin);
  if (rawMax <= 0) return null;

  const isMonthly = granularity === 'month';
  const factor = isMonthly ? WEEKS_PER_MONTH_FACTOR : 1;

  return {
    minHours: Number((rawMin * factor).toFixed(1)),
    maxHours: Number((rawMax * factor).toFixed(1)),
    contractNumber: chosen.contractNumber,
    contractType: chosen.contractType,
    isMonthlyEstimate: isMonthly,
  };
}

/** Deterministic year -> CSS token mapping so colors never shift when toggling other years. */
export function getYearSeriesColorToken(year: number, currentYear: number): string {
  const offset =
    (((currentYear - year) % CHART_SERIES_TOKEN_COUNT) + CHART_SERIES_TOKEN_COUNT) %
    CHART_SERIES_TOKEN_COUNT;
  return `--chart-series-${offset + 1}`;
}

/** Picks a clean Y-axis ceiling (~4-6 grid intervals) with ~12% headroom above peakHours. */
export function computeNiceYAxisMax(peakHours: number): number {
  if (!Number.isFinite(peakHours) || peakHours <= 0) return 40;
  const target = peakHours * 1.12;
  const niceSteps = [5, 10, 20, 25, 40, 50, 100, 200, 250, 500];
  const step = niceSteps.find((s) => target / s <= 6) ?? Math.ceil(target / 5 / 100) * 100;
  return Math.ceil(target / step) * step;
}

/** Unions years from API and staff history/contracts, strictly capped at currentYear, descending. */
export function deriveAvailableYears(
  apiYears: number[],
  staffDetails: StaffDetails | null,
  currentYear: number
): number[] {
  const yearSet = new Set<number>([currentYear]);
  for (const y of apiYears) {
    if (Number.isInteger(y) && y <= currentYear) yearSet.add(y);
  }

  let earliestYear = currentYear;
  if (staffDetails?.createdAt) {
    const cy = new Date(staffDetails.createdAt).getFullYear();
    if (!Number.isNaN(cy)) earliestYear = Math.min(earliestYear, cy);
  }
  for (const c of staffDetails?.contracts ?? []) {
    if (c.effectiveFrom) {
      const ey = new Date(c.effectiveFrom).getFullYear();
      if (!Number.isNaN(ey)) earliestYear = Math.min(earliestYear, ey);
    }
  }
  for (let y = earliestYear; y <= currentYear; y++) {
    yearSet.add(y);
  }

  return Array.from(yearSet).sort((a, b) => b - a);
}

export interface YearSeriesDataset {
  year: number;
  months: MonthlyWorkingHoursItem[];
  quarterWeeks: WeeklyWorkingHoursItem[];
  isoWeeks: WeeklyWorkingHoursItem[];
}

export interface PeriodPointMeta {
  index: number;
  totalHours: number | null;
  shiftsCount: number;
  startDate?: string;
  endDate?: string;
}

/** Normalizes 1..N data points across month, 4-periods/month, and ISO-week granularities. */
export function extractPeriodPoints(
  ds: YearSeriesDataset,
  granularity: ChartGranularity
): PeriodPointMeta[] {
  if (granularity === 'month') {
    return ds.months.map((m) => ({
      index: m.month,
      totalHours: m.totalHours,
      shiftsCount: m.shiftsCount,
    }));
  }
  const source = granularity === 'quarter_month' ? ds.quarterWeeks : ds.isoWeeks;
  return source.map((w) => ({
    index: w.index,
    totalHours: w.totalHours,
    shiftsCount: w.shiftsCount,
    startDate: w.startDate,
    endDate: w.endDate,
  }));
}

/** Returns X-axis upper bound (12, 48, or 52/53 depending on selected ISO years). */
export function computeXAxisMax(
  datasets: YearSeriesDataset[],
  granularity: ChartGranularity
): number {
  if (granularity === 'month') return 12;
  if (granularity === 'quarter_month') return 48;
  return datasets.reduce((max, ds) => Math.max(max, ds.isoWeeks.length), 52);
}

/** Formats "YYYY-MM-DD" -> "dd/MM" (vi) or "MM/dd" (en) without Date() timezone drift. */
export function formatShortDayMonth(ymd: string, isEn: boolean): string {
  const parts = ymd.split('-');
  if (parts.length !== 3) return ymd;
  return isEn ? `${parts[1]}/${parts[2]}` : `${parts[2]}/${parts[1]}`;
}

export interface BuildChartOptionParams {
  datasets: YearSeriesDataset[];
  currentYear: number;
  granularity: ChartGranularity;
  yAxisMax: number;
  theme: string;
  prefersReducedMotion: boolean;
  isEn: boolean;
  contractBand: ContractHoursBand | null;
  showContractBand: boolean;
  labels: {
    xAxisName: string;
    xAxisWeekName: string;
    yAxisName: string;
    monthShort: (m: number) => string;
    monthLong: (m: number) => string;
    quarterWeekShort: (m: number, w: number) => string;
    quarterWeekLong: (m: number, w: number) => string;
    isoWeekShort: (w: number) => string;
    isoWeekLong: (w: number) => string;
    hoursUnit: string;
    shiftsLabel: (count: number) => string;
    contractMinLabel: (hours: number) => string;
    contractMaxLabel: (hours: number) => string;
    contractBandTooltip: (min: number, max: number, isMonthly: boolean) => string;
  };
}

export function buildWorkingHoursChartOption({
  datasets,
  currentYear,
  granularity,
  yAxisMax,
  theme,
  prefersReducedMotion,
  isEn,
  contractBand,
  showContractBand,
  labels,
}: BuildChartOptionParams): WfmChartOption {
  const isMultiYear = datasets.length > 1;
  const isWeekly = granularity !== 'month';
  const xAxisMax = computeXAxisMax(datasets, granularity);
  const palette = getChartThemePalette(theme);

  const metaLookup = new Map<string, PeriodPointMeta>();
  for (const ds of datasets) {
    for (const p of extractPeriodPoints(ds, granularity)) {
      metaLookup.set(`${ds.year}-${p.index}`, p);
    }
  }

  const formatXAxisLabel = (val: number): string => {
    if (val === 0) return '0';
    if (!Number.isInteger(val) || val < 1 || val > xAxisMax) return '';
    if (granularity === 'month') return labels.monthShort(val);
    if (granularity === 'quarter_month') {
      const m = Math.floor((val - 1) / 4) + 1;
      const w = ((val - 1) % 4) + 1;
      return labels.quarterWeekShort(m, w);
    }
    return labels.isoWeekShort(val);
  };

  const formatTooltipTitle = (idx: number): string => {
    if (granularity === 'month') return labels.monthLong(idx);
    if (granularity === 'quarter_month') {
      const m = Math.floor((idx - 1) / 4) + 1;
      const w = ((idx - 1) % 4) + 1;
      return labels.quarterWeekLong(m, w);
    }
    return labels.isoWeekLong(idx);
  };

  const activeBand = showContractBand ? contractBand : null;

  return {
    animation: !prefersReducedMotion,
    animationDuration: 240,
    aria: { enabled: true },
    grid: {
      top: 32,
      left: 16,
      right: isMultiYear ? 64 : 24,
      bottom: isWeekly ? 56 : 16,
      containLabel: true,
    },
    dataZoom: isWeekly
      ? [
          { type: 'inside', xAxisIndex: 0, filterMode: 'none' },
          {
            type: 'slider',
            xAxisIndex: 0,
            filterMode: 'none',
            height: 22,
            bottom: 8,
            borderColor: palette.axisLine,
            backgroundColor: palette.zoomBg,
            fillerColor: palette.zoomFiller,
            textStyle: { color: palette.textMuted, fontSize: 10 },
            labelFormatter: (val: number) => formatXAxisLabel(Math.round(val)),
          },
        ]
      : [],
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: palette.surfaceElevated,
      borderColor: palette.borderStrong,
      borderWidth: 1,
      textStyle: { color: palette.text, fontSize: 12 },
      axisPointer: {
        type: 'line',
        lineStyle: { color: palette.axisLine, type: 'dashed' },
      },
      formatter: (params: unknown) => {
        const items = Array.isArray(params) ? params : [];
        if (items.length === 0) return '';
        const periodVal = Number(items[0]?.axisValue ?? 0);
        if (!Number.isInteger(periodVal) || periodVal < 1 || periodVal > xAxisMax) return '';

        const rows = items
          .filter(
            (it) => Array.isArray(it.value) && it.value[1] !== null && it.value[1] !== undefined
          )
          .map((it) => {
            const year = String(it.seriesName);
            const hours = Number(it.value[1]);
            const meta = metaLookup.get(`${year}-${periodVal}`);
            const shifts = meta?.shiftsCount ?? 0;
            const dateRange =
              meta?.startDate && meta?.endDate
                ? ` <span style="color:${palette.textMuted}">[${formatShortDayMonth(meta.startDate, isEn)}–${formatShortDayMonth(meta.endDate, isEn)}]</span>`
                : '';
            const dot = `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${it.color};margin-right:6px;"></span>`;
            return `<div style="display:flex;justify-content:space-between;gap:14px;font-variant-numeric:tabular-nums;margin-top:3px;">
              <span>${dot}<strong>${year}</strong>${dateRange}</span>
              <span><strong>${hours} ${labels.hoursUnit}</strong> <span style="color:${palette.textMuted}">(${labels.shiftsLabel(shifts)})</span></span>
            </div>`;
          });

        if (rows.length === 0) return '';

        const bandFootnote = activeBand
          ? `<div style="margin-top:6px;padding-top:5px;border-top:1px solid ${palette.border};font-size:11px;color:${palette.successText};font-variant-numeric:tabular-nums;">
              ${labels.contractBandTooltip(activeBand.minHours, activeBand.maxHours, activeBand.isMonthlyEstimate)}
            </div>`
          : '';

        return `<div style="font-weight:600;margin-bottom:4px;">${formatTooltipTitle(periodVal)}</div>${rows.join('')}${bandFootnote}`;
      },
    },
    xAxis: {
      type: 'value',
      min: 0,
      max: xAxisMax,
      ...(isWeekly ? { minInterval: 1 } : { interval: 1 }),
      name: isWeekly ? labels.xAxisWeekName : labels.xAxisName,
      nameLocation: 'end',
      nameTextStyle: { color: palette.textMuted, fontSize: 11, padding: [0, 0, 0, 4] },
      axisLine: { show: true, onZero: true, lineStyle: { color: palette.axisLine } },
      axisTick: { show: true, lineStyle: { color: palette.axisLine } },
      splitLine: { show: false },
      axisLabel: {
        color: palette.textMuted,
        fontSize: 11,
        formatter: formatXAxisLabel,
      },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: yAxisMax,
      name: labels.yAxisName,
      nameTextStyle: { color: palette.textMuted, fontSize: 11, align: 'left' },
      axisLine: { show: true, lineStyle: { color: palette.axisLine } },
      axisLabel: { color: palette.textMuted, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    series: datasets.map((ds, seriesIdx) => {
      const color = resolveCssToken(
        getYearSeriesColorToken(ds.year, currentYear),
        palette.primary
      );
      const points = Array.from({ length: xAxisMax }, (_, idx) => {
        const index = idx + 1;
        const found = metaLookup.get(`${ds.year}-${index}`);
        return [index, found ? found.totalHours : null];
      });

      const attachBand = seriesIdx === 0 && activeBand !== null;

      return {
        name: String(ds.year),
        type: 'line',
        smooth: false,
        connectNulls: false,
        clip: true,
        symbol: 'circle',
        showSymbol: !isWeekly || !isMultiYear,
        symbolSize: isWeekly ? 5 : 7,
        itemStyle: { color, borderColor: palette.surface, borderWidth: 1.5 },
        lineStyle: { width: 2.25, color },
        endLabel: {
          show: isMultiYear,
          formatter: '{a}',
          distance: 10,
          fontWeight: 600,
          fontSize: 12,
          color,
        },
        labelLayout: { moveOverlap: 'shiftY' },
        emphasis: {
          focus: 'series',
          scale: 1.45,
          lineStyle: { width: 3.75 },
          endLabel: { fontWeight: 700, fontSize: 13 },
        },
        blur: {
          lineStyle: { opacity: 0.22 },
          itemStyle: { opacity: 0.22 },
          endLabel: { opacity: 0.28 },
        },
        ...(attachBand && activeBand
          ? {
              markArea: {
                silent: true,
                itemStyle: {
                  color: palette.successSoft,
                  borderWidth: 0,
                },
                data: [[{ yAxis: activeBand.minHours }, { yAxis: activeBand.maxHours }]],
              },
              markLine: {
                silent: true,
                symbol: ['none', 'none'],
                animation: false,
                data: [
                  ...(activeBand.minHours > 0 && activeBand.minHours < activeBand.maxHours
                    ? [
                        {
                          yAxis: activeBand.minHours,
                          lineStyle: {
                            color: palette.warning,
                            type: 'dashed' as const,
                            width: 1.25,
                          },
                          label: {
                            show: true,
                            position: 'insideStartBottom' as const,
                            formatter: labels.contractMinLabel(activeBand.minHours),
                            color: palette.warningText,
                            fontSize: 10,
                            fontWeight: 600,
                          },
                        },
                      ]
                    : []),
                  {
                    yAxis: activeBand.maxHours,
                    lineStyle: {
                      color: palette.success,
                      type: 'dashed' as const,
                      width: 1.25,
                    },
                    label: {
                      show: true,
                      position: 'insideStartTop' as const,
                      formatter: labels.contractMaxLabel(activeBand.maxHours),
                      color: palette.successText,
                      fontSize: 10,
                      fontWeight: 600,
                    },
                  },
                ],
              },
            }
          : {}),
        data: points,
      };
    }),
  };
}
