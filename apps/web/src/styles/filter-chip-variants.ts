import { cva } from 'class-variance-authority';

/** The one home of the filter chip's look: a switched-off one is dashed and struck through. */
export const filterChipVariants = cva(
  'group focus-ring inline-flex min-h-8 max-w-[min(15rem,100%)] cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-3 py-1 text-left text-sm transition-colors hover:bg-muted active:bg-pressed',
  {
    variants: {
      pressed: {
        true: 'text-foreground',
        false:
          'border-dashed text-muted-foreground line-through hover:text-foreground active:text-foreground',
      },
    },
  },
);
