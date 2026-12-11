'use client';

import Link from 'next/link';
import { useI18n } from '@/features/i18n';

export type NewTabLinkProps = { href: string; children: string };

export function NewTabLink({ href, children }: NewTabLinkProps) {
  const { messages } = useI18n();

  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" className="link">
      {children}
      <span className="sr-only"> {messages.auth.register.opensInNewTab}</span>
    </Link>
  );
}
