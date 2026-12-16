import type { ReactNode } from 'react';
import { WEEK_TAB_TITLE_ID } from '../../constants';

type WeekTabHeadingProps = { title: string; badges?: ReactNode; action?: ReactNode };

/** The card's heading row: the title with its badges beside it, then the action (C2). */
export function WeekTabHeading({ title, badges, action }: WeekTabHeadingProps) {
  return (
    <div className="section-heading-row">
      <div className="inline-row">
        <h2 id={WEEK_TAB_TITLE_ID} className="section-title">
          {title}
        </h2>
        {badges}
      </div>
      {action}
    </div>
  );
}
