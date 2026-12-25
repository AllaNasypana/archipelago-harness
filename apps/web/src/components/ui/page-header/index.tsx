import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { GuardedLink } from '@/components/ui/guarded-link';

/** The `id` of the page `h1`; focus moves to it after an action removed its own trigger. */
export const PAGE_TITLE_ID = 'page-title';

type PageHeaderProps = {
  backHref?: string;
  backLabel?: string;
  title: string;
  subtitle?: string;
  /** Under the title as it is, for a subtitle that is read on its own. */
  subtitleSlot?: ReactNode;
  children?: ReactNode;
  /** Right of the title from `sm`, full width below it on a phone. */
  actions?: ReactNode;
};

export function PageHeader({
  backHref,
  backLabel,
  title,
  subtitle,
  subtitleSlot,
  children,
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      {backHref && backLabel ? (
        <GuardedLink
          href={backHref}
          className="link inline-flex items-center gap-1 self-start text-sm wrap-anywhere"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {backLabel}
        </GuardedLink>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1
            id={PAGE_TITLE_ID}
            className="page-title flex flex-wrap items-center gap-x-3 gap-y-2 break-words"
            tabIndex={-1}
          >
            <span className="min-w-0 break-words">{title}</span>
            {children}
          </h1>
          {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
          {subtitleSlot}
        </div>
        {actions}
      </div>
    </header>
  );
}
