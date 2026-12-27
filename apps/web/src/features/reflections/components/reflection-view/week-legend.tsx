import type { ReactElement } from 'react';
import { SeriesDot } from './series-dot';

type WeekLegendProps = { label: string; series: string[] };

export function WeekLegend({ label, series }: WeekLegendProps): ReactElement {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
      {series.map((name, index) => (
        <li key={index} className="flex min-w-0 items-center gap-2">
          <SeriesDot series={index} />
          <span className="min-w-0 wrap-anywhere">{name}</span>
        </li>
      ))}
    </ul>
  );
}
