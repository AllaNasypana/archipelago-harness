import { render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

/** The providers every web spec needs: i18n and the leave guard (wrapper for `renderHook`). */
export function TestProviders({
  locale = 'en',
  children,
}: {
  locale?: Locale;
  children: ReactNode;
}) {
  return (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>{children}</LeaveGuardProvider>
    </I18nProvider>
  );
}

export function renderWithI18n(ui: ReactElement, locale: Locale = 'en') {
  return render(<TestProviders locale={locale}>{ui}</TestProviders>);
}
