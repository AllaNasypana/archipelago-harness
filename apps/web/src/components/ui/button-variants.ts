import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'focus-ring inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        outline: 'border border-input bg-card text-foreground shadow-sm',
        ghost: 'bg-transparent hover:bg-muted',
      },
      size: {
        default: 'h-10 px-4',
        icon: 'size-9',
      },
    },
    compoundVariants: [{ variant: 'default', size: 'default', className: 'shadow-sm' }],
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
