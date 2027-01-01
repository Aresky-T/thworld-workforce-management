import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from 'react';
import * as echarts from 'echarts/core';
import type { ECElementEvent } from 'echarts/core';
import {
  BarChart,
  CustomChart,
  HeatmapChart,
  LineChart,
  PieChart,
  type BarSeriesOption,
  type CustomSeriesOption,
  type HeatmapSeriesOption,
  type LineSeriesOption,
  type PieSeriesOption,
} from 'echarts/charts';
import {
  AriaComponent,
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  TooltipComponent,
  VisualMapComponent,
  type AriaComponentOption,
  type DataZoomComponentOption,
  type GridComponentOption,
  type LegendComponentOption,
  type MarkAreaComponentOption,
  type MarkLineComponentOption,
  type TooltipComponentOption,
  type VisualMapComponentOption,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  HeatmapChart,
  CustomChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  MarkAreaComponent,
  MarkLineComponent,
  VisualMapComponent,
  AriaComponent,
  SVGRenderer,
]);

export type WfmChartOption = echarts.ComposeOption<
  | LineSeriesOption
  | BarSeriesOption
  | PieSeriesOption
  | HeatmapSeriesOption
  | CustomSeriesOption
  | GridComponentOption
  | TooltipComponentOption
  | LegendComponentOption
  | DataZoomComponentOption
  | MarkAreaComponentOption
  | MarkLineComponentOption
  | VisualMapComponentOption
  | AriaComponentOption
>;

export interface EChartBoxHandle {
  highlightSeries: (seriesName: string) => void;
  downplaySeries: (seriesName: string) => void;
  resize: () => void;
}

interface EChartBoxProps {
  option: WfmChartOption;
  className?: string;
  style?: CSSProperties;
  onChartClick?: (params: ECElementEvent) => void;
}

export const EChartBox = forwardRef<EChartBoxHandle, EChartBoxProps>(
  ({ option, className, style, onChartClick }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const instanceRef = useRef<echarts.ECharts | null>(null);
    const clickHandlerRef = useRef<typeof onChartClick>(onChartClick);

    useEffect(() => {
      clickHandlerRef.current = onChartClick;
    }, [onChartClick]);

    useImperativeHandle(ref, () => ({
      highlightSeries: (seriesName) => {
        instanceRef.current?.dispatchAction({ type: 'highlight', seriesName });
      },
      downplaySeries: (seriesName) => {
        instanceRef.current?.dispatchAction({ type: 'downplay', seriesName });
      },
      resize: () => {
        if (instanceRef.current && !instanceRef.current.isDisposed()) {
          instanceRef.current.resize();
        }
      },
    }));

    // Initialize once and dispose cleanly under React 19 StrictMode.
    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const chart = echarts.init(el, undefined, { renderer: 'svg' });
      instanceRef.current = chart;

      const handleClick = (params: ECElementEvent) => {
        clickHandlerRef.current?.(params);
      };
      chart.on('click', handleClick);

      const ro = new ResizeObserver(() => {
        if (!chart.isDisposed()) chart.resize();
      });
      ro.observe(el);

      return () => {
        chart.off('click', handleClick);
        ro.disconnect();
        chart.dispose();
        instanceRef.current = null;
      };
    }, []);

    useEffect(() => {
      const chart = instanceRef.current;
      if (!chart || chart.isDisposed()) return;
      chart.setOption(option, { notMerge: true, lazyUpdate: true });
    }, [option]);

    return (
      <div
        ref={containerRef}
        className={className}
        style={{
          cursor: onChartClick ? 'pointer' : undefined,
          ...style,
        }}
      />
    );
  }
);

EChartBox.displayName = 'EChartBox';
export default EChartBox;
