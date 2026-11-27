import type { Metadata } from 'next';
import { SearchX } from 'lucide-react';
import { AuthFrame } from '@/components/layout/auth-frame';
import { LogoMark } from '@/components/layout/logo-mark';
import { ButtonLink } from '@/components/ui/button-link';
import { PageStateBlock } from '@/components/ui/page-state-block';
import { defaultLocale, getMessages } from '@/features/i18n';
import { fontVariables } from './fonts';
import './globals.css';

// No locale is known for an unmatched URL, so the page renders in the default locale.
const { common, notFound } = getMessages(defaultLocale);

export const metadata: Metadata = { title: notFound.pageTitle };

export default function GlobalNotFound() {
  return (
    <html lang={defaultLocale} className={`${fontVariables} h-full`}>
      <body className="min-h-full flex flex-col">
        <AuthFrame logo={<LogoMark name={common.appName} />}>
          <PageStateBlock
            bare
            icon={SearchX}
            tone="bg-muted text-muted-foreground"
            code="404"
            title={notFound.title}
            text={notFound.text}
            actions={<ButtonLink href={`/${defaultLocale}`}>{notFound.backHome}</ButtonLink>}
          />
        </AuthFrame>
      </body>
    </html>
  );
}
