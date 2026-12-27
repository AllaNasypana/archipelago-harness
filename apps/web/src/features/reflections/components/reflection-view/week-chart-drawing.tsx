import type { ReactElement } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { SERIES_COLORS } from '../../constants';
import type { WeekChartDay, WeekChartView } from '../../types';
import { WeekChartSegment } from './week-chart-segment';

type WeekChartDrawingProps = { view: WeekChartView };

/**
 * Recharts measures the wrapping of a label with the tick's `style`, not with inherited CSS, and
 * copies it onto a `span`, where a size without a unit is dropped.
 */
const TICK = { fill: 'var(--muted-foreground)', style: { fontSize: '12px' } };

/** The stacked bars over an axis in hours. Its sizes are the ones `WeekChart` lays days over. */
export function WeekChartDrawing({ view }: WeekChartDrawingProps): ReactElement {
  const ticks = view.ticks.map((tick) => tick.minutes);

  return (
    <BarChart
      data={view.days}
      responsive
      width="100%"
      height={240}
      margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
      accessibilityLayer={false}
    >
      <CartesianGrid vertical={false} stroke="var(--border)" />
      <XAxis
        dataKey="weekday"
        height={24}
        interval={0}
        axisLine={{ stroke: 'var(--input)' }}
        tickLine={false}
        tickSize={0}
        tickMargin={4}
        tick={TICK}
      />
      <YAxis
        width={48}
        ticks={ticks}
        domain={[0, Math.max(...ticks)]}
        interval={0}
        tickFormatter={(minutes: number) =>
          view.ticks.find((tick) => tick.minutes === minutes)?.label ?? ''
        }
        axisLine={false}
        tickLine={false}
        tickSize={0}
        tickMargin={4}
        tick={TICK}
      />
      {view.series.map((_, series) => (
        <Bar
          key={series}
          dataKey={(day: WeekChartDay) => day.minutes[series]}
          stackId="day"
          fill={SERIES_COLORS[series]?.fill}
          barSize={24}
          isAnimationActive={false}
          shape={WeekChartSegment}
          minPointSize={(_value, index) => (view.days[index]?.minutes[series] ? 4 : 0)}
        />
      ))}
    </BarChart>
  );
}
