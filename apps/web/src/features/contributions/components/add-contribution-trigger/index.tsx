'use client';

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormDialogTrigger } from '@/components/ui/form-dialog';
import { useI18n } from '@/features/i18n';

export function AddContributionTrigger({
  className,
  variant,
}: {
  className?: string;
  variant?: 'default' | 'outline';
}) {
  const { messages } = useI18n();

  return (
    <FormDialogTrigger asChild>
      <Button type="button" variant={variant} className={className}>
        <Plus aria-hidden="true" className="size-4" />
        {messages.contributions.add.action}
      </Button>
    </FormDialogTrigger>
  );
}
