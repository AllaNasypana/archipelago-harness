export type MinutesRow = { goalId: string; minutes: number };

/** One row per Goal with the sum of its rows. */
export function minutesPerGoalOf(rows: readonly MinutesRow[]): MinutesRow[] {
  const minutesOf = new Map<string, number>();
  for (const { goalId, minutes } of rows) {
    minutesOf.set(goalId, (minutesOf.get(goalId) ?? 0) + minutes);
  }
  return Array.from(minutesOf, ([goalId, minutes]) => ({ goalId, minutes }));
}

export type Baseline = {
  number: number;
  goals: { goalId: string; plannedAttention: number }[];
};
export type PlannedFigure = MinutesRow & {
  plannedAttention: number;
  actual: number | null;
};
export type UnplannedFigure = MinutesRow & { actual: number | null };
export type VersionFigures = {
  version: number;
  focusMinutes: number;
  unplannedMinutes: number;
  focus: number | null;
  unplanned: number | null;
  goals: PlannedFigure[];
  unplannedGoals: UnplannedFigure[];
};
export type AttentionFigures = {
  trackedMinutes: number;
  goals: MinutesRow[];
  original: VersionFigures | null;
  current: VersionFigures | null;
};

const mostMinutesFirst = (a: MinutesRow, b: MinutesRow): number =>
  b.minutes - a.minutes ||
  (a.goalId < b.goalId ? -1 : a.goalId > b.goalId ? 1 : 0);

function versionFigures(
  baseline: Baseline,
  rows: MinutesRow[],
  tracked: number,
): VersionFigures {
  const minutesOf = new Map(rows.map((row) => [row.goalId, row.minutes]));
  const planned = new Set(baseline.goals.map((goal) => goal.goalId));
  const share = (minutes: number): number | null =>
    tracked === 0 ? null : (100 * minutes) / tracked;
  const goals = baseline.goals.map(({ goalId, plannedAttention }) => {
    const minutes = minutesOf.get(goalId) ?? 0;
    return { goalId, plannedAttention, minutes, actual: share(minutes) };
  });
  const focusMinutes = goals.reduce((sum, goal) => sum + goal.minutes, 0);
  const unplannedMinutes = tracked - focusMinutes;
  return {
    version: baseline.number,
    focusMinutes,
    unplannedMinutes,
    focus: share(focusMinutes),
    unplanned: share(unplannedMinutes),
    goals,
    unplannedGoals: rows
      .filter((row) => row.minutes > 0 && !planned.has(row.goalId))
      .sort(mostMinutesFirst)
      .map(({ goalId, minutes }) => ({
        goalId,
        minutes,
        actual: share(minutes),
      })),
  };
}

/** Exact minutes and unrounded shares of a week against its Original and Current (BR-024). */
export function weekAttentionOf(
  minutes: MinutesRow[],
  baselines: { original: Baseline; current: Baseline } | null,
): AttentionFigures {
  const rows = minutes.filter((row) => row.minutes > 0);
  const trackedMinutes = rows.reduce((sum, row) => sum + row.minutes, 0);
  return {
    trackedMinutes,
    goals: rows
      .map(({ goalId, minutes }) => ({ goalId, minutes }))
      .sort(mostMinutesFirst),
    original:
      baselines && versionFigures(baselines.original, rows, trackedMinutes),
    current:
      baselines && versionFigures(baselines.current, rows, trackedMinutes),
  };
}
