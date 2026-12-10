import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ContributionListError } from './contribution-list-error';

const onRetry = vi.fn();
const TEXTS = {
  en: {
    title: "Couldn't load contributions",
    text: 'Check your connection and try again.',
    retry: 'Try again',
  },
  uk: {
    title: 'Не вдалося завантажити внески',
    text: 'Перевірте зʼєднання та спробуйте ще раз.',
    retry: 'Спробувати ще раз',
  },
} as const;

beforeEach(() => onRetry.mockReset());

describe('ContributionListError', () => {
  it.each(['en', 'uk'] as const)('shows the %s title, text and Try again (AC-3)', (locale) => {
    renderWithI18n(<ContributionListError retry={{ onRetry, isPending: false }} />, locale);

    expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
    expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
    expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('calls onRetry once per click on Try again (AC-3)', async () => {
    renderWithI18n(<ContributionListError retry={{ onRetry, isPending: false }} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows Try again busy and inert while the retry is pending (AC-3)', async () => {
    renderWithI18n(<ContributionListError retry={{ onRetry, isPending: true }} />);

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.setup().click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it.each(['en', 'uk'] as const)(
    'inside a card (inline) shows the %s title as text, not a heading, with the text and Try again (US-04-11-web AC-4)',
    async (locale) => {
      renderWithI18n(
        <ContributionListError inline retry={{ onRetry, isPending: false }} />,
        locale,
      );

      expect(screen.queryByRole('heading')).toBeNull();
      expect(screen.getByText(TEXTS[locale].title)).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      await userEvent.setup().click(screen.getByRole('button', { name: TEXTS[locale].retry }));
      expect(onRetry).toHaveBeenCalledTimes(1);
    },
  );
});
