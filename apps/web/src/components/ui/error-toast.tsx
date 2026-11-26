'use client';

import { CircleAlert, CircleCheck, Clock, Info, X } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { buttonVariants } from './button-variants';

export type ErrorToastContent = {
  tone: 'destructive' | 'warning' | 'info' | 'success';
  title: string;
  description?: string;
};
export type ToastId = string | number;

const TONES = {
  destructive: { Icon: CircleAlert, box: 'border-destructive bg-card text-destructive', icon: '' },
  warning: {
    Icon: Clock,
    box: 'border-warning bg-warning-soft text-foreground',
    icon: 'text-warning',
  },
  info: { Icon: Info, box: 'border-info bg-info-soft text-foreground', icon: 'text-info' },
  success: {
    Icon: CircleCheck,
    box: 'border-success bg-success-soft text-foreground',
    icon: 'text-success',
  },
};

export function ErrorToast({
  tone,
  title,
  description,
  onDismiss,
  className,
}: ErrorToastContent & { onDismiss: () => void; className?: string }) {
  const { messages } = useI18n();
  const { Icon, box, icon } = TONES[tone];

  return (
    <div
      className={cn(
        'flex w-[min(calc(100vw-2rem),24rem)] items-start gap-2 rounded-md border p-3 text-sm shadow-sm',
        box,
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn('size-4 shrink-0', icon)} />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        {description ? <p>{description}</p> : null}
      </div>
      <button
        type="button"
        aria-label={messages.toast.dismiss}
        onClick={onDismiss}
        className={cn(buttonVariants({ variant: 'ghost', size: 'iconSm' }), '-m-1')}
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

/** Every call makes a new toast, so a repeated error is an addition to the live region again. */
export function showErrorToast(content: ErrorToastContent): ToastId {
  return toast.custom((id) => <ErrorToast {...content} onDismiss={() => toast.dismiss(id)} />, {
    duration: Infinity,
    dismissible: false, // only the Close button dismisses; no swipe or pointer capture
  });
}

export function dismissErrorToast(id: ToastId) {
  toast.dismiss(id);
}
