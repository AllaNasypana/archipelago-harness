import { Clock } from 'lucide-react';

export type GoalOverdueBadgeProps = { label: string };

export function GoalOverdueBadge({ label }: GoalOverdueBadgeProps) {
  return (
    <span className="badge badge-warning">
      <Clock aria-hidden="true" className="size-3" />
      {label}
    </span>
  );
}
