import { CircleAlert, Clock } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { SignInNotice } from '../types';

const toneClasses = {
  destructive: 'border-destructive bg-card text-destructive',
  warning: 'border-warning bg-warning-soft text-foreground',
};

/** Always mounted, so a notice inserted later is announced. */
export function SignInAlert({ notice }: { notice: SignInNotice | null }) {
  const Icon = notice?.tone === 'warning' ? Clock : CircleAlert;

  return (
    <div
      role="alert"
      className={
        notice
          ? cn(
              'flex flex-wrap items-start gap-2 rounded-md border p-3 text-sm',
              toneClasses[notice.tone],
            )
          : undefined
      }
    >
      {notice ? (
        <>
          <Icon
            aria-hidden="true"
            className={cn('size-4 shrink-0', notice.tone === 'warning' && 'text-warning')}
          />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{notice.title}</p>
            {notice.visibleText ? (
              <p aria-hidden={notice.announcedText ? 'true' : undefined}>{notice.visibleText}</p>
            ) : null}
            {notice.announcedText ? <p className="sr-only">{notice.announcedText}</p> : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
