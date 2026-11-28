import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { useRetryProjectLoad } from '../hooks/use-retry-project-load';
import { ProjectLoadError } from './project-load-error';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('../hooks/use-retry-project-load', () => ({ useRetryProjectLoad: vi.fn() }));

const retry = vi.fn();
const TEXTS = {
  en: {
    heading: 'Project',
    title: "Couldn't load the project",
    text: 'Check your connection and try again.',
    retry: 'Try again',
  },
  uk: {
    heading: 'Проєкт',
    title: 'Не вдалося завантажити проєкт',
    text: 'Перевірте зʼєднання та спробуйте ще раз.',
    retry: 'Спробувати ще раз',
  },
} as const;

beforeEach(() => {
  retry.mockReset();
  vi.mocked(useRetryProjectLoad).mockReturnValue({ retry, isPending: false });
});

describe('ProjectLoadError', () => {
  it.each(['en', 'uk'] as const)(
    'shows the h1, the h2 title, the text and Try again in %s (AC-4, AC-5)',
    (locale) => {
      renderWithI18n(<ProjectLoadError />, locale);

      expect(screen.getByRole('heading', { level: 1, name: TEXTS[locale].heading })).toBeVisible();
      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
    },
  );

  it('calls retry once when Try again is clicked (AC-4)', async () => {
    renderWithI18n(<ProjectLoadError />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the button busy and disabled while the retry is pending (AC-4)', async () => {
    vi.mocked(useRetryProjectLoad).mockReturnValue({ retry, isPending: true });
    renderWithI18n(<ProjectLoadError />);

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.setup().click(button);
    expect(retry).not.toHaveBeenCalled();
  });

  it('shows no project data (AC-4)', () => {
    renderWithI18n(<ProjectLoadError />);

    expect(screen.queryByText('No goals yet')).toBeNull();
    expect(screen.queryByRole('region')).toBeNull();
  });
});
