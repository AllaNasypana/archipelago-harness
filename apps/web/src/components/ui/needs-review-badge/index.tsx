import { TriangleAlert } from 'lucide-react';

/** The Needs Review badge of a version; the caller passes its label. */
export function NeedsReviewBadge({ label }: { label: string }) {
  return (
    <span className="badge badge-warning">
      <TriangleAlert aria-hidden="true" className="size-3" />
      {label}
    </span>
  );
}
