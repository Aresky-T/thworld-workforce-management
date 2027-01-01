import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, Plus, RotateCcw, ShieldCheck, TrendingUp, ZoomIn, ZoomOut } from 'lucide-react';
import api from '@/apis';
import { EChartBox, type EChartBoxHandle } from '@/components/common/EChartBox';
import SegmentedControl from '@/components/common/SegmentedControl';
import useChartTheme from '@/hooks/useChartTheme';
import { useStaffStore } from '@/store/useStaffStore';
import {
  buildWorkingHoursChartOption,
  computeNiceYAxisMax,
  deriveAvailableYears,
  extractPeriodPoints,
  getYearSeriesColorToken,
  MAX_COMPARISON_YEARS,
  resolveActiveContractBand,
  type ChartGranularity,
  type YearSeriesDataset,
} from '@/features/staff/utils/workingHoursChart';
import ChartCard from '@/components/common/ChartCard';

interface MonthlyWorkingHoursChartProps {
  staffId: string | null;
}

export const MonthlyWorkingHoursChart = ({ staffId }: MonthlyWorkingHoursChartProps) => {
  const { t, i18n } = useTranslation();
  const staffDetails = useStaffStore((s) => s.details);
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  const [selectedYears, setSelectedYears] = useState<number[]>([currentYear]);
  const [granularity, setGranularity] = useState<ChartGranularity>('month');
  const [manualYMax, setManualYMax] = useState<number | null>(null);
  const [yMaxDraft, setYMaxDraft] = useState<string | null>(null);
  const [showContractBand, setShowContractBand] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);

  const { theme, prefersReducedMotion } = useChartTheme();
  const chartRef = useRef<EChartBoxHandle | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  // Independent per-year query: past years never go stale; current year refreshes every 5m / SSE.
  const yearQueries = useQueries({
    queries: selectedYears.map((year) => ({
      queryKey: ['staffMonthlyHours', staffId, year] as const,
      queryFn: () => api.schedule.getStaffMonthlyWorkingHours(staffId!, year),
      enabled: !!staffId,
      staleTime: year < currentYear ? Infinity : 5 * 60_000,
      gcTime: 30 * 60_000,
    })),
  });

  const apiAvailableYears = useMemo(() => {
    const set = new Set<number>();
    yearQueries.forEach((q) => {
      q.data?.data?.data?.availableYears?.forEach((y) => set.add(y));
    });
    return Array.from(set);
  }, [yearQueries]);

  const availableYears = useMemo(
    () => deriveAvailableYears(apiAvailableYears, staffDetails, currentYear),
    [apiAvailableYears, staffDetails, currentYear]
  );

  const datasets = useMemo<YearSeriesDataset[]>(() => {
    return selectedYears
      .map((year, idx) => {
        const res = yearQueries[idx]?.data?.data?.data;
        if (!res) return null;
        return {
          year,
          months: res.months,
          quarterWeeks: res.quarterWeeks ?? [],
          isoWeeks: res.isoWeeks ?? [],
        };
      })
      .filter((d): d is YearSeriesDataset => d !== null)
      .sort((a, b) => b.year - a.year);
  }, [selectedYears, yearQueries]);

  const peakHours = useMemo(() => {
    let max = 0;
    for (const ds of datasets) {
      for (const p of extractPeriodPoints(ds, granularity)) {
        if (p.totalHours !== null && p.totalHours > max) max = p.totalHours;
      }
    }
    return max;
  }, [datasets, granularity]);

  const contractBand = useMemo(
    () => resolveActiveContractBand(staffDetails, granularity),
    [staffDetails, granularity]
  );

  const autoYMax = useMemo(() => {
    const ceiling =
      showContractBand && contractBand ? Math.max(peakHours, contractBand.maxHours) : peakHours;
    return computeNiceYAxisMax(ceiling);
  }, [peakHours, showContractBand, contractBand]);
  const effectiveYMax = manualYMax ?? autoYMax;
  const isClipped = manualYMax !== null && manualYMax < peakHours;

  const currentYearTotal = useMemo(() => {
    const cur = datasets.find((d) => d.year === currentYear);
    if (!cur) return 0;
    const points = granularity === 'iso_week' ? extractPeriodPoints(cur, 'iso_week') : cur.months;
    return Number(points.reduce((sum, p) => sum + (p.totalHours ?? 0), 0).toFixed(2));
  }, [datasets, currentYear, granularity]);

  const isEn = i18n.language.startsWith('en');

  const option = useMemo(
    () =>
      buildWorkingHoursChartOption({
        datasets,
        currentYear,
        granularity,
        yAxisMax: effectiveYMax,
        theme,
        prefersReducedMotion,
        isEn,
        contractBand,
        showContractBand,
        labels: {
          xAxisName: t('staff.dashboard.chart.xAxisName'),
          xAxisWeekName: t('staff.dashboard.chart.xAxisWeekName'),
          yAxisName: t('staff.dashboard.chart.yAxisName'),
          monthShort: (m) => t('staff.dashboard.chart.monthShort', { month: m }),
          monthLong: (m) => t('staff.dashboard.chart.monthLong', { month: m }),
          quarterWeekShort: (m, w) =>
            t('staff.dashboard.chart.quarterWeekShort', { month: m, week: w }),
          quarterWeekLong: (m, w) =>
            t('staff.dashboard.chart.quarterWeekLong', { month: m, week: w }),
          isoWeekShort: (w) => t('staff.dashboard.chart.isoWeekShort', { week: w }),
          isoWeekLong: (w) => t('staff.dashboard.chart.isoWeekLong', { week: w }),
          hoursUnit: t('staff.dashboard.chart.hoursUnit'),
          shiftsLabel: (count) => t('staff.dashboard.chart.shiftsCount', { count }),
          contractMinLabel: (hours) => t('staff.dashboard.chart.contractMinLabel', { hours }),
          contractMaxLabel: (hours) => t('staff.dashboard.chart.contractMaxLabel', { hours }),
          contractBandTooltip: (min, max, isMonthly) =>
            t(
              isMonthly
                ? 'staff.dashboard.chart.contractBandTooltipMonthly'
                : 'staff.dashboard.chart.contractBandTooltipWeekly',
              { min, max }
            ),
        },
      }),
    [
      datasets,
      currentYear,
      granularity,
      effectiveYMax,
      theme,
      prefersReducedMotion,
      isEn,
      contractBand,
      showContractBand,
      t,
    ]
  );

  const handleGranularityChange = (next: string) => {
    setGranularity(next as ChartGranularity);
    setManualYMax(null);
    setYMaxDraft(null);
  };

  const toggleYear = (year: number) => {
    setSelectedYears((prev) => {
      if (prev.includes(year)) {
        if (prev.length <= 1) return prev;
        return prev.filter((y) => y !== year);
      }
      if (prev.length >= MAX_COMPARISON_YEARS) return prev;
      return [...prev, year].sort((a, b) => b - a);
    });
  };

  const applyZoomFactor = useCallback(
    (factor: number) => {
      const next = Math.max(20, Math.round((effectiveYMax * factor) / 10) * 10);
      setManualYMax(next);
      setYMaxDraft(null);
    },
    [effectiveYMax]
  );

  const commitManualYMax = useCallback(() => {
    if (yMaxDraft === null) return;
    const parsed = Number(yMaxDraft);
    if (Number.isFinite(parsed) && parsed >= 10) {
      setManualYMax(Math.round(parsed));
    }
    setYMaxDraft(null);
  }, [yMaxDraft]);

  // Show the 6 most recent years inline, plus any older years that are currently selected.
  const inlineYears = useMemo(() => {
    const top6 = availableYears.slice(0, 6);
    const extraSelected = selectedYears.filter((y) => !top6.includes(y));
    return [...top6, ...extraSelected].sort((a, b) => b - a);
  }, [availableYears, selectedYears]);

  const overflowYears = useMemo(
    () => availableYears.filter((y) => !inlineYears.includes(y)),
    [availableYears, inlineYears]
  );

  const isSingleYear = selectedYears.length === 1;
  const sortedYearsLabel = [...selectedYears].sort((a, b) => a - b).join(', ');
  const captionText =
    granularity === 'quarter_month'
      ? isSingleYear
        ? t('staff.dashboard.chart.captionSingleQuarter', { year: selectedYears[0] })
        : t('staff.dashboard.chart.captionMultiQuarter', { years: sortedYearsLabel })
      : granularity === 'iso_week'
        ? isSingleYear
          ? t('staff.dashboard.chart.captionSingleIso', { year: selectedYears[0] })
          : t('staff.dashboard.chart.captionMultiIso', { years: sortedYearsLabel })
        : isSingleYear
          ? t('staff.dashboard.chart.captionSingle', { year: selectedYears[0] })
          : t('staff.dashboard.chart.captionMulti', { years: sortedYearsLabel });

  const isInitialLoading = yearQueries.some((q) => q.isLoading) && datasets.length === 0;
  const hasLoadError = yearQueries.some((q) => q.isError) && datasets.length === 0;

  const renderActionBar = useCallback(
    () => (
      <>
        <SegmentedControl
          name="working-hours-granularity"
          value={granularity}
          onChange={handleGranularityChange}
          options={[
            { value: 'month', label: t('staff.dashboard.chart.granularity.month') },
            {
              value: 'quarter_month',
              label: t('staff.dashboard.chart.granularity.quarterMonth'),
            },
            { value: 'iso_week', label: t('staff.dashboard.chart.granularity.isoWeek') },
          ]}
        />

        <div className="chart-zoom-controls" aria-label={t('staff.dashboard.chart.yAxisZoomLabel')}>
          <span className="chart-zoom-label">{t('staff.dashboard.chart.yMaxLabel')}</span>
          <button
            type="button"
            className="chart-zoom-btn"
            onClick={() => applyZoomFactor(0.8)}
            aria-label={t('staff.dashboard.chart.zoomIn')}
            title={t('staff.dashboard.chart.zoomIn')}
          >
            <ZoomIn size={14} />
          </button>
          <input
            type="number"
            min={10}
            step={10}
            className="chart-zoom-input"
            value={yMaxDraft ?? String(effectiveYMax)}
            onChange={(e) => setYMaxDraft(e.target.value)}
            onBlur={commitManualYMax}
            onKeyDown={(e) => e.key === 'Enter' && commitManualYMax()}
            aria-label={t('staff.dashboard.chart.yMaxInputAria')}
          />
          <button
            type="button"
            className="chart-zoom-btn"
            onClick={() => applyZoomFactor(1.25)}
            aria-label={t('staff.dashboard.chart.zoomOut')}
            title={t('staff.dashboard.chart.zoomOut')}
          >
            <ZoomOut size={14} />
          </button>
          {manualYMax !== null && (
            <button
              type="button"
              className="chart-zoom-btn"
              onClick={() => {
                setManualYMax(null);
                setYMaxDraft(null);
              }}
              title={t('staff.dashboard.chart.resetAuto')}
            >
              <RotateCcw size={13} />
              <span>{t('staff.dashboard.chart.auto')}</span>
            </button>
          )}
        </div>
      </>
    ),
    [applyZoomFactor, granularity, commitManualYMax, effectiveYMax, manualYMax, yMaxDraft, t]
  );

  const renderFooter = useCallback(
    () => (
      <div
        className="year-selector-bar"
        role="group"
        aria-label={t('staff.dashboard.chart.compareYearsLabel')}
      >
        <span className="year-selector-label">{t('staff.dashboard.chart.compareYearsLabel')}:</span>
        {inlineYears.map((year) => {
          const isSelected = selectedYears.includes(year);
          const colorVar = `var(${getYearSeriesColorToken(year, currentYear)})`;
          const isOnlySelected = isSelected && selectedYears.length === 1;
          const reachedMax = !isSelected && selectedYears.length >= MAX_COMPARISON_YEARS;

          return (
            <button
              key={year}
              type="button"
              aria-pressed={isSelected}
              disabled={reachedMax}
              className={`year-chip ${isSelected ? 'is-selected' : ''}`}
              style={{ '--chip-color': colorVar } as React.CSSProperties}
              title={
                isOnlySelected
                  ? t('staff.dashboard.chart.minOneYearHint')
                  : reachedMax
                    ? t('staff.dashboard.chart.maxYearsHint', { max: MAX_COMPARISON_YEARS })
                    : String(year)
              }
              onClick={() => toggleYear(year)}
              onMouseEnter={() => isSelected && chartRef.current?.highlightSeries(String(year))}
              onMouseLeave={() => isSelected && chartRef.current?.downplaySeries(String(year))}
            >
              <span className="year-chip-dot" style={{ background: colorVar }} />
              <span>{year}</span>
              {isSelected && <Check size={12} />}
            </button>
          );
        })}

        {overflowYears.length > 0 && (
          <div className="year-more-wrapper" ref={moreRef}>
            <button
              type="button"
              className="year-chip"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
            >
              <Plus size={12} />
              <span>{t('staff.dashboard.chart.moreYears')}</span>
            </button>
            {moreOpen && (
              <div className="year-more-popover" role="menu">
                {overflowYears.map((year) => {
                  const colorVar = `var(${getYearSeriesColorToken(year, currentYear)})`;
                  const reachedMax = selectedYears.length >= MAX_COMPARISON_YEARS;
                  return (
                    <button
                      key={year}
                      type="button"
                      role="menuitem"
                      disabled={reachedMax}
                      className="year-more-item"
                      onClick={() => {
                        toggleYear(year);
                        setMoreOpen(false);
                      }}
                    >
                      <span className="year-chip-dot" style={{ background: colorVar }} />
                      <span>{year}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {selectedYears.length > 1 && (
          <button
            type="button"
            className="chart-zoom-btn"
            onClick={() => setSelectedYears([currentYear])}
          >
            {t('staff.dashboard.chart.currentYearOnly')}
          </button>
        )}

        {contractBand && (
          <button
            type="button"
            aria-pressed={showContractBand}
            className={`chart-toggle-chip ${showContractBand ? 'is-active' : ''}`}
            onClick={() => setShowContractBand((v) => !v)}
            title={t('staff.dashboard.chart.contractBandHint', {
              min: contractBand.minHours,
              max: contractBand.maxHours,
            })}
          >
            <ShieldCheck size={13} aria-hidden="true" />
            <span>
              {t(
                contractBand.isMonthlyEstimate
                  ? 'staff.dashboard.chart.contractBandMonthlyChip'
                  : 'staff.dashboard.chart.contractBandWeeklyChip',
                { min: contractBand.minHours, max: contractBand.maxHours }
              )}
            </span>
          </button>
        )}
      </div>
    ),
    [
      showContractBand,
      contractBand,
      currentYear,
      selectedYears,
      inlineYears,
      overflowYears,
      moreOpen,
      t,
    ]
  );

  return (
    <ChartCard
      className="working-hours-card mt-4"
      icon={<TrendingUp size={18} style={{ color: 'var(--color-primary)' }} />}
      title={t(
        granularity === 'iso_week'
          ? 'staff.dashboard.chart.yearTotalIsoSummary'
          : 'staff.dashboard.chart.yearTotalSummary',
        { year: currentYear, hours: currentYearTotal }
      )}
      subtitle={
        isClipped && (
          <span className="chart-clip-warning">
            {t('staff.dashboard.chart.clippedWarning', { peak: peakHours })}
          </span>
        )
      }
      isLoading={isInitialLoading}
      isError={hasLoadError}
      loadingText={t('staff.dashboard.chart.loading')}
      errorText={t('staff.dashboard.chart.loadError')}
      caption={captionText}
      actions={<div className="working-hours-header">{renderActionBar()}</div>}
      footer={renderFooter()}
    >
      <EChartBox ref={chartRef} option={option} className="working-hours-plot" />
    </ChartCard>
  );

  // return (
  //   <div className="glass-panel working-hours-card mt-4">
  //     <div className="working-hours-header">
  //       <div className="working-hours-meta">
  //         <TrendingUp size={18} style={{ color: 'var(--color-primary)' }} />
  //         <span>
  //           {t(
  //             granularity === 'iso_week'
  //               ? 'staff.dashboard.chart.yearTotalIsoSummary'
  //               : 'staff.dashboard.chart.yearTotalSummary',
  //             { year: currentYear, hours: currentYearTotal }
  //           )}
  //         </span>
  //         {isClipped && (
  //           <span className="chart-clip-warning">
  //             {t('staff.dashboard.chart.clippedWarning', { peak: peakHours })}
  //           </span>
  //         )}
  //       </div>
  //       {renderActionBar()}
  //     </div>

  //     <figure className="working-hours-figure">
  //       <div className="working-hours-plot">
  //         {isInitialLoading ? (
  //           <div className="empty-state" style={{ textAlign: 'center', paddingTop: '140px' }}>
  //             {t('staff.dashboard.chart.loading')}
  //           </div>
  //         ) : hasLoadError ? (
  //           <div className="empty-state" style={{ textAlign: 'center', paddingTop: '140px' }}>
  //             {t('staff.dashboard.chart.loadError')}
  //           </div>
  //         ) : (
  //           <EChartBox ref={chartRef} option={option} className="working-hours-plot" />
  //         )}
  //       </div>

  //       {renderFooter()}

  //       <figcaption className="working-hours-caption">{captionText}</figcaption>
  //     </figure>
  //   </div>
  // );
};

export default MonthlyWorkingHoursChart;
