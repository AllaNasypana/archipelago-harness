import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { WeekTabsFallback } from './index';

describe('WeekTabsFallback (US-06-19-web AC-6, AC-7, Drift)', () => {
  it.each([
    ['en', 'Weekly Focus sections', ['Plan', 'Comparison', 'History']],
    ['uk', 'Розділи тижневого фокусу', ['План', 'Порівняння', 'Історія']],
  ] as const)(
    'shows the tab names as plain text in a named nav in %s (AC-7)',
    (locale, label, names) => {
      renderWithI18n(<WeekTabsFallback />, locale);

      expect(screen.getByRole('navigation', { name: label })).toBeVisible();
      for (const name of names) expect(screen.getByText(name)).toBeVisible();
      expect(screen.queryByRole('link')).toBeNull();
    },
  );
});
