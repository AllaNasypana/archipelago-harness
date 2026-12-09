import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ContributionListEmpty } from './contribution-list-empty';

const TEXTS = {
  en: {
    title: 'No contributions this week',
    text: 'Add the time you spent on a goal, or change the dates to see earlier weeks.',
  },
  uk: {
    title: 'Цього тижня внесків немає',
    text: 'Додайте час, витрачений на ціль, або змініть дати, щоб побачити попередні тижні.',
  },
} as const;

describe('ContributionListEmpty', () => {
  it.each(['en', 'uk'] as const)('shows the %s title and mockup text (AC-3)', (locale) => {
    renderWithI18n(<ContributionListEmpty locale={locale} />, locale);

    expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
    expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
  });

  it('has no action and no table (AC-3, C2)', () => {
    renderWithI18n(<ContributionListEmpty locale="en" />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
