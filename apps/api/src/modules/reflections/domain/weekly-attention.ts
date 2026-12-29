type GoalMinutesRow = { goalId: string; minutes: number };

/**
 * The Goals with time: those of the Current Plan in plan order, then the others; without a plan all
 * of them. Each list keeps the order it was given in.
 */
export function goalsWithTimeOf<T extends GoalMinutesRow>(attention: {
  goals: T[];
  current: { goals: T[]; unplannedGoals: T[] } | null;
}): T[] {
  const { goals, current } = attention;
  if (current === null) return goals;
  const planned = current.goals.filter((goal) => goal.minutes > 0);
  return [...planned, ...current.unplannedGoals];
}

/** One cell per date, in the order of `dates`; `0` for a date without a row of the Goal. */
export function daysOf(
  goalId: string,
  dates: string[],
  rows: { goalId: string; date: string; minutes: number }[],
): { date: string; minutes: number }[] {
  const minutesOn = new Map(
    rows
      .filter((row) => row.goalId === goalId)
      .map((row) => [row.date, row.minutes]),
  );
  return dates.map((date) => ({ date, minutes: minutesOn.get(date) ?? 0 }));
}
