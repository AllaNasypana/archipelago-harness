import { cva } from 'class-variance-authority';

/** The one home of the filter pill's look: the selected one is filled and bold, not colour. */
export const pillVariants = cva(
  'focus-ring inline-flex h-8 cursor-pointer items-center rounded-full border px-3 text-sm transition-colors disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      selected: {
        true: 'border-primary bg-primary-soft font-medium text-primary',
        false: 'border-input bg-card text-foreground hover:bg-muted active:bg-pressed',
      },
    },
  },
);
