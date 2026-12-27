/** No filter, so no filter part; a cursor is never part of the key (ADR-013). */
export const PAST_WEEKS_QUERY_KEY = ['reflections', 'list'] as const;

/** The `id` of the Goal Progress heading, which names its section and its table. */
export const GOAL_PROGRESS_TITLE_ID = 'reflections-goal-progress-title';

/** The `id` of the Weekly Attention heading, which names its section. */
export const WEEKLY_ATTENTION_TITLE_ID = 'reflections-weekly-attention-title';

/** By series index: eight Goals in the approved order, then Other goals. Full class names. */
export const SERIES_COLORS = [
  { fill: 'var(--chart-1)', dot: 'bg-chart-1' },
  { fill: 'var(--chart-2)', dot: 'bg-chart-2' },
  { fill: 'var(--chart-3)', dot: 'bg-chart-3' },
  { fill: 'var(--chart-4)', dot: 'bg-chart-4' },
  { fill: 'var(--chart-5)', dot: 'bg-chart-5' },
  { fill: 'var(--chart-6)', dot: 'bg-chart-6' },
  { fill: 'var(--chart-7)', dot: 'bg-chart-7' },
  { fill: 'var(--chart-8)', dot: 'bg-chart-8' },
  { fill: 'var(--chart-other)', dot: 'bg-chart-other' },
];
