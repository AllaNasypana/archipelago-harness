import type { ReactNode } from 'react';
import { WEEK_TAB_TITLE_ID } from '../../constants';

type WeekTabHeadingProps = {
  title: string;
  badges?: ReactNode;
  action?: ReactNode;
  count?: ReactNode;
};

/**
 * The card's heading row: the title with its badges beside it, then the action (C2) or, on
 * History, the count of versions.
 */
export function WeekTabHeading({ title, badges, action, count }: WeekTabHeadingProps) {
  return (
    <div className={count ? 'split-row' : 'section-heading-row'}>
      <div className="inline-row">
        <h2 id={WEEK_TAB_TITLE_ID} className="section-title">
          {title}
        </h2>
        {badges}
      </div>
      {action}
      {count}
    </div>
  );
}
