import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';

export function renderWithI18n(ui: ReactElement, locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      {ui}
    </I18nProvider>,
  );
}
