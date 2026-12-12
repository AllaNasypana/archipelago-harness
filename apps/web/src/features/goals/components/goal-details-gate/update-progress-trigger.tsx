'use client';

import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormDialogTrigger } from '@/components/ui/form-dialog';
import { useI18n } from '@/features/i18n';

/** Outline in the section; primary and marked `data-empty-history` in the empty history (C2). */
export function UpdateProgressTrigger({ isEmptyHistory = false }: { isEmptyHistory?: boolean }) {
  const { messages } = useI18n();

  return (
    <FormDialogTrigger asChild>
      <Button
        type="button"
        variant={isEmptyHistory ? 'default' : 'outline'}
        className={isEmptyHistory ? undefined : 'w-full xs:w-auto'}
        data-empty-history={isEmptyHistory ? '' : undefined}
      >
        <SlidersHorizontal aria-hidden="true" className="size-4" />
        {messages.goals.details.updateProgress}
      </Button>
    </FormDialogTrigger>
  );
}
