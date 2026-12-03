import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { renderWithI18n } from '@/test/render-with-i18n';
import { CreateGoalLoadError } from './create-goal-load-error';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/use-retry-load', () => ({ useRetryLoad: vi.fn() }));

const retry = vi.fn();
const TEXTS = {
  en: {
    title: "Couldn't load your projects",
    text: 'Check your connection and try again.',
    retry: 'Try again',
  },
  uk: {
    title: 'Не вдалося завантажити ваші проєкти',
    text: "Перевірте з'єднання і спробуйте ще раз.",
    retry: 'Спробувати ще раз',
  },
} as const;

beforeEach(() => {
  retry.mockReset();
  vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: false });
});

describe('CreateGoalLoadError (AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the h2 title, the text and Try again in %s (AC-6)',
    (locale) => {
      renderWithI18n(<CreateGoalLoadError />, locale);

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
    },
  );

  it('has no h1 and no back link: the page header owns them (AC-6, C2)', () => {
    renderWithI18n(<CreateGoalLoadError />);

    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('calls retry once when Try again is clicked (AC-6)', async () => {
    renderWithI18n(<CreateGoalLoadError />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the button busy and disabled while the retry is pending (AC-6)', async () => {
    vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: true });
    renderWithI18n(<CreateGoalLoadError />);

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});
