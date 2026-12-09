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

describe('ContributionListEmpty action (US-04-04-web AC-1)', () => {
  it('renders the action it is given inside the block, after the text (AC-1)', () => {
    renderWithI18n(
      <ContributionListEmpty
        locale="en"
        action={<button type="button">Add Contribution</button>}
      />,
    );

    const action = screen.getByRole('button', { name: 'Add Contribution' });
    expect(action).toBeVisible();
    expect(
      screen.getByText(TEXTS.en.text).compareDocumentPosition(action) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
