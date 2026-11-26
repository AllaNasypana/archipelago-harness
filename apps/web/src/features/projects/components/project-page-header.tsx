import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

type ProjectPageHeaderProps = {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
};

export function ProjectPageHeader({
  backHref,
  backLabel,
  title,
  subtitle,
  children,
}: ProjectPageHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      <Link href={backHref} className="link inline-flex items-center gap-1 self-start text-sm">
        <ArrowLeft aria-hidden="true" className="size-4" />
        {backLabel}
      </Link>
      <div className="min-w-0">
        <h1
          className="page-title flex flex-wrap items-center gap-x-3 gap-y-2 break-words"
          tabIndex={-1}
        >
          <span className="min-w-0 break-words">{title}</span>
          {children}
        </h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
      </div>
    </header>
  );
}
