import { cva } from 'class-variance-authority';

/**
 * The one home of button interaction states (web-patterns §9a): hover and pressed change color
 * only, focus is `focus-ring`, and `disabled` and `aria-disabled` look and behave the same.
 */
export const buttonVariants = cva(
  'focus-ring inline-flex cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active',
        outline:
          'border border-input bg-card text-foreground shadow-sm hover:bg-muted active:bg-pressed',
        // Text takes the caller's color at rest and `foreground` on the hover and pressed surfaces.
        ghost:
          'bg-transparent hover:bg-muted hover:text-foreground active:bg-pressed active:text-foreground',
        // A drag handle: `ghost` at rest with a grab cursor; `touch-none` hands touch to the drag.
        // The cursor variants add specificity, so they beat the base `cursor-pointer`.
        grip: 'bg-transparent text-muted-foreground touch-none hover:bg-muted hover:text-foreground active:bg-pressed active:text-foreground enabled:cursor-grab aria-pressed:bg-muted aria-pressed:text-foreground aria-pressed:ring-2 aria-pressed:ring-ring aria-pressed:cursor-grabbing',
        // A destructive text action (Log Out): no surface, so the red keeps its contrast.
        danger:
          'bg-transparent text-destructive underline-offset-4 hover:underline active:text-destructive-active',
        // The filled confirm of an irreversible action (Delete); `danger` is the text-only form.
        destructive:
          'bg-destructive text-primary-foreground hover:bg-destructive-active active:bg-destructive-active',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-2',
        icon: 'size-9',
        // 24px: the WCAG 2.5.8 minimum target, for a control inside a compact surface (a toast).
        iconSm: 'size-6 rounded-sm',
      },
    },
    compoundVariants: [
      { variant: ['default', 'destructive'], size: 'default', className: 'shadow-sm' },
    ],
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
