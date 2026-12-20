import type { UseGoalImpact } from '../../types';

type GoalImpactLinesProps = Pick<UseGoalImpact, 'state' | 'lines'> & { loadingText: string };

/** The list items a read adds: the loading line while it runs, the weeks lines once it answered. */
export function GoalImpactLines({ state, lines, loadingText }: GoalImpactLinesProps) {
  if (state === 'loading') {
    return (
      <li>
        <span role="status" className="text-muted-foreground">
          {loadingText}
        </span>
      </li>
    );
  }
  return lines.map((line) => <li key={line}>{line}</li>);
}
