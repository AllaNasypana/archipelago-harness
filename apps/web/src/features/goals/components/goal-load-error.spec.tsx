import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalLoadError } from './goal-load-error';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/use-retry-load', () => ({ useRetryLoad: vi.fn() }));

const retry = vi.fn();
const TEXTS = {
  en: {
    heading: 'Goal',
    title: "Couldn't load the goal",
    text: 'Check your connection and try again.',
    retry: 'Try again',
    back: 'Goals',
  },
  uk: {
    heading: 'Ціль',
    title: 'Не вдалося завантажити ціль',
    text: 'Перевірте зʼєднання та спробуйте ще раз.',
    retry: 'Спробувати ще раз',
    back: 'Цілі',
  },
} as const;

beforeEach(() => {
  retry.mockReset();
  vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: false });
});

describe('GoalLoadError', () => {
  it.each(['en', 'uk'] as const)(
    'shows the h1, the h2 title, the text, a back link and Try again in %s (AC-4, AC-5)',
    (locale) => {
      renderWithI18n(<GoalLoadError />, locale);

      expect(screen.getByRole('heading', { level: 1, name: TEXTS[locale].heading })).toBeVisible();
      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('link', { name: TEXTS[locale].back })).toHaveAttribute(
        'href',
        `/${locale}/goals`,
      );
      expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
    },
  );

  it('calls retry once when Try again is clicked (AC-4)', async () => {
    renderWithI18n(<GoalLoadError />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the button busy and disabled while the retry is pending (AC-4)', async () => {
    vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: true });
    renderWithI18n(<GoalLoadError />);

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.setup().click(button);
    expect(retry).not.toHaveBeenCalled();
  });

  it('shows no Goal data (AC-4)', () => {
    renderWithI18n(<GoalLoadError />);

    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.queryByText('Details')).toBeNull();
  });
});
