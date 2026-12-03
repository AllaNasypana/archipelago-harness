import { cn } from '@/lib/utils/cn';

type ProgressBarProps = { value: number; size?: 'default' | 'sm'; className?: string };

/** Decorative: the percentage text beside it carries the value. */
export function ProgressBar({ value, size = 'default', className }: ProgressBarProps) {
  return (
    <progress
      max={100}
      value={value}
      aria-hidden="true"
      className={cn('progress-bar', size === 'sm' && 'progress-bar-sm', className)}
    />
  );
}
