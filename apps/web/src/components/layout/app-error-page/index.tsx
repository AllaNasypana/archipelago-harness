'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { AuthFrame } from '@/components/layout/auth-frame';
import { LogoMark } from '@/components/layout/logo-mark';
import { buttonVariants } from '@/components/ui/button-variants';
import { PageStateBlock } from '@/components/ui/page-state-block';
import type { Messages } from '@/features/i18n';

export type AppErrorPageProps = {
  appName: string;
  messages: Messages['errorPage'];
  onTryAgain: () => void;
};

/** Renders without an i18n provider: the root layout may be the part that failed. */
export function AppErrorPage({ appName, messages, onTryAgain }: AppErrorPageProps) {
  return (
    <>
      <title>{messages.pageTitle}</title>
      <AuthFrame logo={<LogoMark name={appName} />}>
        <PageStateBlock
          bare
          icon={CircleAlert}
          tone="bg-muted text-destructive"
          title={messages.title}
          text={messages.appText}
          actions={
            <button type="button" className={buttonVariants()} onClick={onTryAgain}>
              <RefreshCw aria-hidden="true" className="size-4" />
              {messages.tryAgain}
            </button>
          }
        />
      </AuthFrame>
    </>
  );
}
