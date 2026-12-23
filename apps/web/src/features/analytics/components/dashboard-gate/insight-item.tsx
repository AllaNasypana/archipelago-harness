import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { cn } from '@/lib/utils/cn';
import type { InsightView } from '../../types';

type InsightItemProps = { view: InsightView };

export function InsightItem({ view }: InsightItemProps): ReactElement {
  const { icon: Icon, tone, title, text, link } = view;

  return (
    <li className="flex items-start gap-3">
      <span aria-hidden="true" className={cn('icon-circle size-9', tone)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium wrap-anywhere">{title}</p>
        <p className="text-sm wrap-anywhere text-muted-foreground">{text}</p>
        {link ? (
          <Link href={link.href} className="icon-link mt-1">
            {link.label}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : null}
      </div>
    </li>
  );
}
