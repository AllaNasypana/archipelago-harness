import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalListError } from './goal-list-error';

vi.mock('@/hooks/use-retry-load', () => ({ useRetryLoad: vi.fn() }));

const retry = vi.fn();
const TEXTS = {
  en: {
    title: "Couldn't load goals",
    text: 'Check your connection and try again.',
    retry: 'Try again',
  },
  uk: {
    title: 'Не вдалося завантажити цілі',
    text: 'Перевірте зʼєднання та спробуйте ще раз.',
    retry: 'Спробувати ще раз',
  },
} as const;

beforeEach(() => {
  retry.mockReset();
  vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: false });
});

describe('GoalListError', () => {
  it.each(['en', 'uk'] as const)(
    'shows the title, the text and Try again in %s (AC-5)',
    (locale) => {
      renderWithI18n(<GoalListError />, locale);

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
    },
  );

  it('owns no page header and no table (AC-5)', () => {
    renderWithI18n(<GoalListError />);

    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('calls the retry hook action once when Try again is clicked, with no toast (AC-5)', async () => {
    renderWithI18n(<GoalListError />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the button busy and disabled while the retry is pending (AC-5)', async () => {
    vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: true });
    renderWithI18n(<GoalListError />);

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.setup().click(button);
    expect(retry).not.toHaveBeenCalled();
  });
});

describe('GoalListError inline (US-03-10-web)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s title, text and Try again inside another card, with no surface or heading (AC-5)',
    (locale) => {
      const { container } = renderWithI18n(<GoalListError inline />, locale);

      expect(screen.getByText(TEXTS[locale].title)).toBeVisible();
      expect(screen.queryByRole('heading')).toBeNull();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('button', { name: TEXTS[locale].retry })).toBeEnabled();
      expect(container.querySelector('.card')).toBeNull();
    },
  );

  it('calls the retry action once when Try again is clicked (AC-5)', async () => {
    renderWithI18n(<GoalListError inline />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });
});

describe('GoalListError with a retry from the caller (US-03-16-web)', () => {
  const onRetry = vi.fn();

  beforeEach(() => {
    onRetry.mockReset();
  });

  it('calls onRetry, not the router refresh, when Try again is clicked (AC-6, AC-8)', async () => {
    renderWithI18n(<GoalListError retry={{ onRetry, isPending: false }} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();
  });

  it('shows the button busy and disabled while isPending, ignoring the hook pending state (AC-8)', async () => {
    renderWithI18n(<GoalListError retry={{ onRetry, isPending: true }} />);

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.setup().click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('is not busy when the caller says not pending, even if the default hook would be (AC-8)', () => {
    vi.mocked(useRetryLoad).mockReturnValue({ retry, isPending: true });
    renderWithI18n(<GoalListError retry={{ onRetry, isPending: false }} />);

    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
  });
});
