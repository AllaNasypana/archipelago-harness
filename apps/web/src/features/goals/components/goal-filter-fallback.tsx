import { PillLinkSkeletonRow } from '@/components/ui/pill-link-skeleton-row';

export function GoalFilterFallback() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <PillLinkSkeletonRow />
      <div className="flex flex-col gap-3 sm:flex-row">
        <span className="skeleton h-10 w-full rounded-md sm:w-44" />
        <span className="skeleton h-10 w-full rounded-md sm:w-56" />
        <span className="skeleton h-10 w-full rounded-md sm:w-44" />
      </div>
    </div>
  );
}
