'use client';

import { AppErrorPage } from '@/components/layout/app-error-page';
import { useI18n } from '@/features/i18n';
import { reloadPage } from '@/lib/utils/reload-page';

export function AppErrorBoundary() {
  const { messages } = useI18n();

  return (
    <AppErrorPage
      appName={messages.common.appName}
      messages={messages.errorPage}
      onTryAgain={reloadPage}
    />
  );
}
