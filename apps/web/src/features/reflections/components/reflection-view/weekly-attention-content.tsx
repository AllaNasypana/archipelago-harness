'use client';

import { Info } from 'lucide-react';
import type { ReactElement } from 'react';
import { PillButton } from '@/components/ui/pill-button';
import { useI18n } from '@/features/i18n';
import { WEEKLY_ATTENTION_TITLE_ID } from '../../constants';
import { useWeekFilter } from '../../hooks/use-week-filter';
import type { AttentionSeries, AttentionWeekday, ProgressRow } from '../../types';
import { toGoalTable } from '../../utils/goal-table';
import { toWeekChartView } from '../../utils/week-chart';
import { GoalGrid } from './goal-grid';
import { ProgressTable } from './progress-table';
import { WeekChart } from './week-chart';
import { WeekFilter } from './week-filter';

type WeeklyAttentionContentProps = {
  weekdays: AttentionWeekday[];
  series: AttentionSeries[];
  progress: ProgressRow[];
};

/**
 * The heading with the views; then the chart or the table of the shown series with the filter, or
 * the progress of every reviewed Goal.
 */
export function WeeklyAttentionContent({
  weekdays,
  series,
  progress,
}: WeeklyAttentionContentProps): ReactElement {
  const { locale, messages } = useI18n();
  const filter = useWeekFilter(series);
  const text = messages.reflections.week.weeklyAttention;
  const isProgress = filter.view === 'progress';
  const descriptions = {
    day: text.description,
    goal: text.descriptionByGoal,
    progress: text.descriptionGoalProgress,
  };

  return (
    <>
      <div className="section-heading-row">
        <h2 id={WEEKLY_ATTENTION_TITLE_ID} className="section-title">
          {text.title}
        </h2>
        <div role="group" aria-label={text.viewGroup} className="flex flex-wrap gap-2">
          <PillButton pressed={filter.view === 'day'} onClick={() => filter.showView('day')}>
            {text.byDay}
          </PillButton>
          <PillButton pressed={filter.view === 'goal'} onClick={() => filter.showView('goal')}>
            {text.byGoal}
          </PillButton>
          <PillButton pressed={isProgress} onClick={() => filter.showView('progress')}>
            {text.goalProgress}
          </PillButton>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{descriptions[filter.view]}</p>
      {isProgress ? (
        <ProgressTable rows={progress} />
      ) : filter.isNoneShown ? (
        <p className="hint-line">
          <Info aria-hidden="true" className="line-icon" />
          {text.noneSelected}
        </p>
      ) : filter.view === 'goal' ? (
        <GoalGrid table={toGoalTable(locale, messages, weekdays, filter.series)} />
      ) : (
        <WeekChart view={toWeekChartView(locale, messages, weekdays, filter.series)} />
      )}
      {!isProgress && (
        <WeekFilter
          series={filter.series}
          isAllShown={filter.isAllShown}
          onToggle={filter.toggle}
          onSelectAll={filter.selectAll}
        />
      )}
    </>
  );
}
