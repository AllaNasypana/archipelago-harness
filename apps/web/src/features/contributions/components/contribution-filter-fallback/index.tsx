import { ContributionFilterGrid } from '../contribution-filter-grid';

const skeleton = <span className="skeleton h-10 w-full rounded-md" />;

export function ContributionFilterFallback() {
  return (
    <ContributionFilterGrid from={skeleton} to={skeleton} project={skeleton} goal={skeleton} />
  );
}
