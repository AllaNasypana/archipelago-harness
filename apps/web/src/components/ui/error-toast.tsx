'use client';

import { CircleAlert, Clock, X } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';

export type ErrorToastContent = {
  tone: 'destructive' | 'warning';
  title: string;
  description?: string;
};
export type ToastId = string | number;

const toneClasses = {
  destructive: 'border-destructive bg-card text-destructive',
  warning: 'border-warning bg-warning-soft text-foreground',
};

export function ErrorToast({
  tone,
  title,
  description,
  onDismiss,
}: ErrorToastContent & { onDismiss: () => void }) {
  const { messages } = useI18n();
  const Icon = tone === 'warning' ? Clock : CircleAlert;

  return (
    <div
      className={cn(
        'flex w-[min(calc(100vw-2rem),24rem)] items-start gap-2 rounded-md border p-3 text-sm shadow-sm',
        toneClasses[tone],
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn('size-4 shrink-0', tone === 'warning' && 'text-warning')}
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        {description ? <p>{description}</p> : null}
      </div>
      <button
        type="button"
        aria-label={messages.toast.dismiss}
        onClick={onDismiss}
        className="focus-ring -m-1 rounded-sm p-1"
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
