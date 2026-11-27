'use client';

import { AppErrorPage } from '@/components/layout/app-error-page';
import { getMessages } from '@/features/i18n';
import { useUrlLocale } from '@/hooks/use-url-locale';
import { reloadPage } from '@/lib/utils/reload-page';

export type GlobalErrorDocumentProps = { className: string };

export function GlobalErrorDocument({ className }: GlobalErrorDocumentProps) {
  const locale = useUrlLocale();
  const messages = getMessages(locale);

  return (
    <html lang={locale} className={className}>
      <body className="min-h-full flex flex-col">
        <AppErrorPage
          appName={messages.common.appName}
          messages={messages.errorPage}
          onTryAgain={reloadPage}
        />
      </body>
    </html>
  );
}
