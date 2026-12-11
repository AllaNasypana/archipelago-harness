import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ProjectListError } from './project-list-error';

vi.mock('@/hooks/use-retry-load', () => ({
  useRetryLoad: () => {
    throw new Error('ProjectListError must not use useRetryLoad');
  },
}));

const onRetry = vi.fn();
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
  onRetry.mockReset();
});

const ui = (isPending = false) => <ProjectListError retry={{ onRetry, isPending }} />;

describe('ProjectListError', () => {
  it.each(['en', 'uk'] as const)(
    'shows the title, the text and Try again in %s (AC-5)',
    (locale) => {
      renderWithI18n(ui(), locale);

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
    },
  );

  it('owns no page header and no table (AC-5)', () => {
    renderWithI18n(ui());

    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('calls the given onRetry once when Try again is clicked, without useRetryLoad (AC-5, AC-6)', async () => {
    renderWithI18n(ui());

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the button busy and disabled while the retry is pending (AC-5, AC-6)', async () => {
    renderWithI18n(ui(true));

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.setup().click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });
});
