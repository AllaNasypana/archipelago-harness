import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { NoActualData } from './no-actual-data';

const TEXT = {
  en: {
    title: 'No actual data',
    text: 'No time is recorded for this week yet, so there is nothing to compare with the plan.',
    link: 'Go to Contributions',
  },
  uk: {
    title: 'Немає фактичних даних',
    text: 'За цей тиждень ще не записано часу, тож порівнювати з планом нічого.',
    link: 'Перейти до Внесків',
  },
} as const;

describe('NoActualData (US-06-11-web AC-5)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the title, the text and a link to Contributions on the current week in %s (AC-5)',
    (locale) => {
      renderWithI18n(<NoActualData locale={locale} isCurrent />, locale);

      expect(screen.getByText(TEXT[locale].title)).toBeVisible();
      expect(screen.getByText(TEXT[locale].text)).toBeVisible();
      expect(screen.getByRole('link', { name: TEXT[locale].link })).toHaveAttribute(
        'href',
        `/${locale}/contributions`,
      );
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the same block with no link on any other week in %s (AC-5)',
    (locale) => {
      renderWithI18n(<NoActualData locale={locale} isCurrent={false} />, locale);

      expect(screen.getByText(TEXT[locale].title)).toBeVisible();
      expect(screen.getByText(TEXT[locale].text)).toBeVisible();
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    },
  );

  it('shows no table and no percentage (AC-5)', () => {
    const { container } = renderWithI18n(<NoActualData locale="en" isCurrent />);

    expect(screen.getByText(TEXT.en.title)).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    expect(container.textContent).not.toMatch(/%/);
  });
});
