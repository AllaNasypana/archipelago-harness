import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { renderWithI18n } from '@/test/render-with-i18n';
import { WeekLoadError } from './index';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams('?week=2026-11-23'),
}));
vi.mock('@/hooks/use-retry-load', () => ({ useRetryLoad: vi.fn() }));

const retry = vi.fn();
const TEXTS = {
  en: {
    title: "Couldn't load the weekly plan",
    text: 'Check your connection and try again.',
    retry: 'Try again',
  },
  uk: {
    title: 'Не вдалося завантажити тижневий план',
    text: 'Перевірте зʼєднання та спробуйте ще раз.',
    retry: 'Спробувати ще раз',
  },
} as const;

beforeEach(() => {
  retry.mockReset();
  vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: false });
});

describe('WeekLoadError (US-06-19-web AC-7)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the title, the text and Try again in %s (AC-7)',
    (locale) => {
      renderWithI18n(<WeekLoadError />, locale);

      expect(screen.getByText(TEXTS[locale].title)).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
    },
  );

  it('re-reads the page when Try again is clicked (AC-7)', async () => {
    renderWithI18n(<WeekLoadError />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the button busy and disabled while the re-read is pending (AC-7)', async () => {
    vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: true });
    renderWithI18n(<WeekLoadError />);

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.setup().click(button);
    expect(retry).not.toHaveBeenCalled();
  });

  it('shows no week control, badge or banner (AC-7)', () => {
    renderWithI18n(<WeekLoadError />);

    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
