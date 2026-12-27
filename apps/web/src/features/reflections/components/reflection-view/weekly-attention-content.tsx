'use client';

import { Info } from 'lucide-react';
import type { ReactElement } from 'react';
import { PillButton } from '@/components/ui/pill-button';
import { useI18n } from '@/features/i18n';
import { WEEKLY_ATTENTION_TITLE_ID } from '../../constants';
import { useWeekFilter } from '../../hooks/use-week-filter';
import type { AttentionSeries, AttentionWeekday } from '../../types';
import { toGoalTable } from '../../utils/goal-table';
import { toWeekChartView } from '../../utils/week-chart';
import { GoalGrid } from './goal-grid';
import { WeekChart } from './week-chart';
import { WeekFilter } from './week-filter';

type WeeklyAttentionContentProps = { weekdays: AttentionWeekday[]; series: AttentionSeries[] };

/** The heading with the views, the chart or the table of the shown series, and the filter. */
export function WeeklyAttentionContent({
  weekdays,
  series,
}: WeeklyAttentionContentProps): ReactElement {
  const { locale, messages } = useI18n();
  const filter = useWeekFilter(series);
  const text = messages.reflections.week.weeklyAttention;

  return (
    <>
      <div className="section-heading-row">
        <h2 id={WEEKLY_ATTENTION_TITLE_ID} className="section-title">
          {text.title}
        </h2>
        <div role="group" aria-label={text.viewGroup} className="flex flex-wrap gap-2">
          <PillButton pressed={!filter.isByGoal} onClick={() => filter.showByGoal(false)}>
            {text.byDay}
          </PillButton>
          <PillButton pressed={filter.isByGoal} onClick={() => filter.showByGoal(true)}>
            {text.byGoal}
          </PillButton>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        {filter.isByGoal ? text.descriptionByGoal : text.description}
      </p>
      {filter.isNoneShown ? (
        <p className="hint-line">
          <Info aria-hidden="true" className="line-icon" />
          {text.noneSelected}
        </p>
      ) : filter.isByGoal ? (
        <GoalGrid table={toGoalTable(locale, messages, weekdays, filter.series)} />
      ) : (
        <WeekChart view={toWeekChartView(locale, messages, weekdays, filter.series)} />
      )}
      <WeekFilter
        series={filter.series}
        isAllShown={filter.isAllShown}
        onToggle={filter.toggle}
        onSelectAll={filter.selectAll}
      />
    </>
  );
}
