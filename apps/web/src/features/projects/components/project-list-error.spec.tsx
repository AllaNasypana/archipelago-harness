import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { useRetryProjectLoad } from '../hooks/use-retry-project-load';
import { ProjectListError } from './project-list-error';

vi.mock('../hooks/use-retry-project-load', () => ({ useRetryProjectLoad: vi.fn() }));

const retry = vi.fn();
const TEXTS = {
  en: {
    title: "Couldn't load projects",
    text: 'Check your connection and try again.',
    retry: 'Try again',
  },
  uk: {
    title: 'Не вдалося завантажити проєкти',
    text: 'Перевірте зʼєднання та спробуйте ще раз.',
    retry: 'Спробувати ще раз',
  },
} as const;

beforeEach(() => {
  retry.mockReset();
  vi.mocked(useRetryProjectLoad).mockReturnValue({ retry, isPending: false });
});

describe('ProjectListError', () => {
  it.each(['en', 'uk'] as const)(
    'shows the title, the text and Try again in %s (AC-5b)',
    (locale) => {
      renderWithI18n(<ProjectListError />, locale);

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
    },
  );

  it('owns no page header and no table (AC-5b)', () => {
    renderWithI18n(<ProjectListError />);

    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('calls retry once when Try again is clicked (AC-5b)', async () => {
    renderWithI18n(<ProjectListError />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the button busy and disabled while the retry is pending (AC-5b)', async () => {
    vi.mocked(useRetryProjectLoad).mockReturnValue({ retry, isPending: true });
    renderWithI18n(<ProjectListError />);

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.setup().click(button);
    expect(retry).not.toHaveBeenCalled();
  });
});
