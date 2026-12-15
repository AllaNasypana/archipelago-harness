'use client';

import type { ReactNode } from 'react';
import { FormDialog } from '@/components/ui/form-dialog';
import type { UpdateProgressGoal } from '../../types';
import { OpenUpdateProgressForm } from './open-update-progress-form';

/** One dialog above both triggers; the form mounts per opening, so it reads the current Goal. */
export function UpdateProgressDialog({
  goal,
  children,
}: {
  goal: UpdateProgressGoal;
  children: ReactNode;
}) {
  return (
    <FormDialog>
      {children}
      <OpenUpdateProgressForm goal={goal} />
    </FormDialog>
  );
}
