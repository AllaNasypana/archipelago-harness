'use client';

import type { ComponentProps } from 'react';
import { GuardedLink } from '@/components/ui/guarded-link';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import type { WeekFocusMark } from '../../types';
import { markWeekFocus } from '../../utils/pending-week-focus';

type WeekMarkedLinkProps = ComponentProps<typeof GuardedLink> & {
  /** The control the focus returns to once the new week renders; none for the shown week or tab. */
  mark?: WeekFocusMark;
};

/** A guarded link of the page that marks itself on a plain click (AC-7, HSA-R1). */
export function WeekMarkedLink({ mark, onClick, ...props }: WeekMarkedLinkProps) {
  return (
    <GuardedLink
      data-week-focus={mark}
      onClick={(event) => {
        onClick?.(event);
        if (mark && !isModifiedClick(event)) markWeekFocus(mark);
      }}
      {...props}
    />
  );
}
