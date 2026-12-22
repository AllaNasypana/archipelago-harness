import type { LucideIcon } from 'lucide-react';
import { buttonVariants } from '@/styles/button-variants';
import type { WeekFocusMark } from '../../types';
import { WeekMarkedLink } from '../week-marked-link';

type WeekStepLinkProps = {
  /** `null`: the step is not possible, so the link is `aria-disabled` and has no `href`. */
  href: string | null;
  label: string;
  icon: LucideIcon;
  mark: WeekFocusMark;
  describedBy?: string;
};

const STEP = `${buttonVariants({ variant: 'outline', size: 'icon' })} shrink-0`;

/** An arrow of the week control: a guarded link, or a named, described `aria-disabled` link. */
export function WeekStepLink({ href, label, icon: Icon, mark, describedBy }: WeekStepLinkProps) {
  const icon = <Icon aria-hidden="true" className="size-4" />;

  if (href === null) {
    return (
      <a
        role="link"
        aria-disabled="true"
        aria-label={label}
        aria-describedby={describedBy}
        className={STEP}
      >
        {icon}
      </a>
    );
  }
  return (
    <WeekMarkedLink href={href} mark={mark} aria-label={label} className={STEP}>
      {icon}
    </WeekMarkedLink>
  );
}
