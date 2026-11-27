'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { PageStateBlock } from '@/components/ui/page-state-block';
import { useI18n } from '@/features/i18n';
import { usePageRetry } from '@/hooks/use-page-retry';

export type PageErrorPageProps = { retry: () => void };

export function PageErrorPage({ retry }: PageErrorPageProps) {
  const { locale, messages } = useI18n();
  const { isPending, handleRetry } = usePageRetry(retry);

  return (
    <>
      <title>{messages.errorPage.pageTitle}</title>
      <PageStateBlock
        icon={CircleAlert}
        tone="bg-muted text-destructive"
        title={messages.errorPage.title}
        text={messages.errorPage.pageText}
        actions={
          <>
            <Button isLoading={isPending} keepFocus onClick={handleRetry}>
              {isPending ? null : <RefreshCw aria-hidden="true" className="size-4" />}
              {messages.errorPage.tryAgain}
            </Button>
            <ButtonLink variant="outline" href={`/${locale}/dashboard`}>
              {messages.notFound.goToDashboard}
            </ButtonLink>
          </>
        }
      />
    </>
  );
}
