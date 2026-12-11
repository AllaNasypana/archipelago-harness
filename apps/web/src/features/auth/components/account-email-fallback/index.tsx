import type { ReactElement } from 'react';
import { getMessages, type Locale } from '@/features/i18n';

export function AccountEmailFallback({ locale }: { locale: Locale }): ReactElement {
  return (
    <section className="card min-h-28" aria-busy="true">
      <p role="status" className="sr-only">
        {getMessages(locale).common.loading}
      </p>
    </section>
  );
}
