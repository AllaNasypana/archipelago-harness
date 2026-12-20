import { createRef } from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IMPACT_ERROR, TRY_AGAIN } from '@/test/fixtures/goal-impact';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ImpactError } from './index';

const onRetry = vi.fn();

function renderError(locale: 'en' | 'uk' = 'en', isRetrying = false) {
  const retryRef = createRef<HTMLButtonElement>();
  renderWithI18n(
    <ImpactError isRetrying={isRetrying} onRetry={onRetry} retryRef={retryRef} />,
    locale,
  );
  return { retryRef, user: userEvent.setup() };
}

beforeEach(() => onRetry.mockReset());

describe('ImpactError (US-06-22-web AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'is a destructive alert titled in %s with a Try again button (AC-4)',
    (locale) => {
      renderError(locale);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveClass('border-destructive');
      expect(alert).toHaveTextContent(IMPACT_ERROR[locale]);
      expect(screen.getByRole('button', { name: TRY_AGAIN[locale] })).toBeInTheDocument();
    },
  );

  it('calls onRetry on a click and holds the button in retryRef (AC-4)', async () => {
    const { retryRef, user } = renderError();

    await user.click(screen.getByRole('button', { name: TRY_AGAIN.en }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(retryRef.current).toBe(screen.getByRole('button', { name: TRY_AGAIN.en }));
  });

  it('shows the button as loading, still focusable, while retrying (AC-4)', () => {
    renderError('en', true);
    const retry = screen.getByRole('button', { name: new RegExp(`^${TRY_AGAIN.en}`) });

    expect(retry).toHaveAttribute('aria-busy', 'true');
    expect(retry).toHaveAttribute('aria-disabled', 'true');
    expect(retry).not.toBeDisabled();
  });
});
