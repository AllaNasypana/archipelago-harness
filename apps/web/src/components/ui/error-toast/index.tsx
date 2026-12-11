'use client';

import { CircleAlert, Clock, Info, X } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/features/i18n';
import { useToastLifetime } from './use-toast-lifetime';
import { cn } from '@/lib/utils/cn';
import { buttonVariants } from '@/components/ui/button-variants';

export type ErrorToastContent = {
  tone: 'destructive' | 'warning' | 'info';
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

/** The toast of `showErrorToast`: it dismisses itself after its lifetime (FR-049). */
function TimedErrorToast({ id, ...content }: { id: ToastId } & ErrorToastContent) {
  const dismiss = () => toast.dismiss(id);
  useToastLifetime(dismiss);
  return <ErrorToast {...content} onDismiss={dismiss} />;
}

/** Every call makes a new toast, so a repeated error is an addition to the live region again. */
export function showErrorToast(content: ErrorToastContent): ToastId {
  return toast.custom((id) => <TimedErrorToast id={id} {...content} />, {
    duration: Infinity, // the lifetime is `useToastLifetime`: sonner's timer cannot pause on focus
    dismissible: false, // only the Close button dismisses; no swipe or pointer capture
  });
}

export function dismissErrorToast(id: ToastId) {
  toast.dismiss(id);
}
