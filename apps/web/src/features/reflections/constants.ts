/** No filter, so no filter part; a cursor is never part of the key (ADR-013). */
export const PAST_WEEKS_QUERY_KEY = ['reflections', 'list'] as const;

/** The `id` of the Weekly Attention heading, which names its section. */
export const WEEKLY_ATTENTION_TITLE_ID = 'reflections-weekly-attention-title';

/** The `id` of the Goals shown heading, which names the group of filter chips. */
export const GOALS_SHOWN_TITLE_ID = 'reflections-goals-shown-title';

/** The key of the Other goals series; a Goal ID is a UUID, so none equals it. */
export const OTHER_SERIES_KEY = 'other';

/** The dashed guides of a Goal progress scale, in percent. */
export const PROGRESS_GUIDES = [0, 25, 50, 75, 100];

/** The tone of a progress by its direction. Full class names; a fall is red, never orange. */
export const PROGRESS_TONES = {
  rise: 'text-info',
  fall: 'text-destructive',
  same: 'text-muted-foreground',
};

/** The answers of Your Reflection, in the order of their fields. */
export const ANSWER_FIELDS = ['wentWell', 'didNotGoAsPlanned', 'willChangeNextWeek'] as const;

/** The longest answer, in UTF-16 units (BR-031). */
export const ANSWER_MAX = 2000;

/** How long after the last key the answers are saved. */
export const AUTOSAVE_DELAY_MS = 1000;

/** The place of the finalization banner, between the page header and the review. */
export const FINALIZE_OUTCOME_SLOT_ID = 'reflections-finalize-outcome';

/** The `id` of the Your Reflection heading, which names its section. */
export const YOUR_REFLECTION_TITLE_ID = 'reflections-your-reflection-title';

/** By step of a By goal cell; 0 is a day without time. Full class names. */
export const CELL_COLORS = [
  'bg-muted text-foreground',
  'bg-chart-step-1 text-foreground',
  'bg-chart-step-2 text-foreground',
  'bg-chart-step-3 text-foreground',
  'bg-chart-step-4 text-primary-foreground',
  'bg-chart-step-5 text-primary-foreground',
];

/** The Goal colours in the approved order, repeated from the twelfth Goal. Full class names. */
export const SERIES_COLORS = [
  { fill: 'var(--chart-1)', dot: 'bg-chart-1' },
  { fill: 'var(--chart-2)', dot: 'bg-chart-2' },
  { fill: 'var(--chart-3)', dot: 'bg-chart-3' },
  { fill: 'var(--chart-4)', dot: 'bg-chart-4' },
  { fill: 'var(--chart-5)', dot: 'bg-chart-5' },
  { fill: 'var(--chart-6)', dot: 'bg-chart-6' },
  { fill: 'var(--chart-7)', dot: 'bg-chart-7' },
  { fill: 'var(--chart-8)', dot: 'bg-chart-8' },
  { fill: 'var(--chart-9)', dot: 'bg-chart-9' },
  { fill: 'var(--chart-10)', dot: 'bg-chart-10' },
  { fill: 'var(--chart-11)', dot: 'bg-chart-11' },
];

/** The grey of Other goals, which no Goal has. */
export const OTHER_SERIES_COLOR = { fill: 'var(--chart-other)', dot: 'bg-chart-other' };
