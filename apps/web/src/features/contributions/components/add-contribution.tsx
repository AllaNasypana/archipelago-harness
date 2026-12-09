'use client';

import type { ReactNode } from 'react';
import { FormDialog } from '@/components/ui/form-dialog';

/**
 * The one owner of the open dialog, above the header, the page and the list: a re-read swaps
 * triggers and blocks inside it, never the owner or the form (R17).
 */
export function AddContribution({ children, dialog }: { children: ReactNode; dialog: ReactNode }) {
  return (
    <FormDialog>
      {children}
      {dialog}
    </FormDialog>
  );
}
