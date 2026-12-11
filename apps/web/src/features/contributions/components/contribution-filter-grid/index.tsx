import type { ReactNode } from 'react';

type ContributionFilterGridProps = {
  from: ReactNode;
  to: ReactNode;
  project: ReactNode;
  goal: ReactNode;
  clear?: ReactNode;
};

const CELL = 'col-span-2 flex flex-col gap-1';

/** The one home of the filter bar layout: two columns below `sm`, a wrapping row from `sm`. */
export function ContributionFilterGrid({
  from,
  to,
  project,
  goal,
  clear,
}: ContributionFilterGridProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
      <div className={`${CELL} sm:w-44`}>{from}</div>
      <div className={`${CELL} sm:w-44`}>{to}</div>
      <div className={`${CELL} sm:w-52`}>{project}</div>
      <div className={`${CELL} sm:w-56`}>{goal}</div>
      {clear ? <div className="col-span-2">{clear}</div> : null}
    </div>
  );
}
