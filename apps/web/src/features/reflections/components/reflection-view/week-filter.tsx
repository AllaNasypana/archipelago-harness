import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { FilterChip } from '@/components/ui/filter-chip';
import { useI18n } from '@/features/i18n';
import { GOALS_SHOWN_TITLE_ID } from '../../constants';
import type { FilteredSeries } from '../../types';
import { SeriesDot } from './series-dot';

type WeekFilterProps = {
  series: FilteredSeries[];
  isAllShown: boolean;
  onToggle: (key: string) => void;
  onSelectAll: () => void;
};

/** A chip per series, which is also the legend of the chart, and Select all. */
export function WeekFilter({
  series,
  isAllShown,
  onToggle,
  onSelectAll,
}: WeekFilterProps): ReactElement {
  const { messages } = useI18n();
  const text = messages.reflections.week.weeklyAttention;

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <div className="section-heading-row">
        <h3 id={GOALS_SHOWN_TITLE_ID} className="text-sm text-muted-foreground">
          {text.goalsShown}
        </h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          keepFocus
          disabled={isAllShown}
          onClick={onSelectAll}
        >
          {text.selectAll}
        </Button>
      </div>
      <div role="group" aria-labelledby={GOALS_SHOWN_TITLE_ID} className="flex flex-wrap gap-2">
        {series.map((one) => (
          <FilterChip key={one.key} pressed={one.isShown} onClick={() => onToggle(one.key)}>
            <SeriesDot color={one.color} isOff={!one.isShown} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{one.name}</span>
              {one.project !== null && (
                <>
                  {' '}
                  <span className="truncate text-xs text-muted-foreground group-hover:text-foreground group-active:text-foreground">
                    {one.project}
                  </span>
                </>
              )}
            </span>
          </FilterChip>
        ))}
      </div>
    </div>
  );
}
