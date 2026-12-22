import { ImpactLoadingLine } from '@/components/ui/impact-loading-line';
import type { UseGoalImpact } from '../../types';

type GoalImpactLinesProps = Pick<UseGoalImpact, 'state' | 'lines'>;

/** The list items a read adds: the loading line while it runs, the weeks lines once it answered. */
export function GoalImpactLines({ state, lines }: GoalImpactLinesProps) {
  if (state === 'loading') return <ImpactLoadingLine />;
  return lines.map((line) => <li key={line}>{line}</li>);
}
