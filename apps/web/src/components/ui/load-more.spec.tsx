import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { LoadMore } from './load-more';

const onActivate = vi.fn();
const FAILED = "Couldn't load more things.";
const TEXT = {
  en: { label: 'Load more', retry: 'Try again', loading: 'Loading…' },
  uk: { label: 'Завантажити ще', retry: 'Спробувати ще раз', loading: 'Завантаження…' },
} as const;

beforeEach(() => {
  onActivate.mockReset();
});

const ui = (state: 'idle' | 'pending' | 'blocked' | 'failed') => (
  <LoadMore state={state} onActivate={onActivate} failed={FAILED} />
);

describe('LoadMore', () => {
  it.each(['en', 'uk'] as const)(
    'idle: an enabled outline button named from common.loadMore.label in %s, no alert (AC-2)',
    (locale) => {
      renderWithI18n(ui('idle'), locale);

      const button = screen.getByRole('button', { name: TEXT[locale].label });
      expect(button).toBeEnabled();
      expect(button).not.toHaveAttribute('aria-busy');
      expect(button).not.toHaveAttribute('aria-disabled');
      expect(screen.queryByRole('alert')).toBeNull();
    },
  );

  it.each(['click', 'Enter', ' '])('activates once by %j (AC-2)', async (how) => {
    renderWithI18n(ui('idle'));
    const user = userEvent.setup();

    if (how === 'click') await user.click(screen.getByRole('button'));
    else {
      await user.tab();
      await user.keyboard(how === ' ' ? ' ' : '{Enter}');
    }

    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'uk'] as const)(
    'pending: label kept, spinner, aria-busy and aria-disabled, still focusable in %s (AC-2, D-03-44)',
    async (locale) => {
      renderWithI18n(ui('pending'), locale);

      const button = screen.getByRole('button', { name: new RegExp(TEXT[locale].label) });
      expect(button).toHaveAttribute('aria-busy', 'true');
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toBeDisabled();
      expect(button).toHaveTextContent(TEXT[locale].loading);
      expect(button.querySelector('svg.animate-spin')).not.toBeNull();
      await userEvent.setup().tab();
      expect(button).toHaveFocus();
    },
  );

  it.each(['pending', 'blocked'] as const)(
    '%s: a second activation is ignored (AC-2)',
    async (state) => {
      renderWithI18n(ui(state));
      const user = userEvent.setup();

      await user.click(screen.getByRole('button'));
      await user.tab();
      await user.keyboard('{Enter} ');

      expect(onActivate).not.toHaveBeenCalled();
    },
  );

  it('blocked: aria-disabled with no spinner and no busy state, still focusable (AC-2)', async () => {
    renderWithI18n(ui('blocked'));

    const button = screen.getByRole('button', { name: TEXT.en.label });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button).not.toBeDisabled();
    expect(button.querySelector('svg')).toBeNull();
    await userEvent.setup().tab();
    expect(button).toHaveFocus();
  });

  it.each(['en', 'uk'] as const)(
    'failed: the given line as the one alert above Try again from common.loadMore.retry in %s (AC-4)',
    async (locale) => {
      renderWithI18n(ui('failed'), locale);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent(FAILED);
      expect(alert.className).toContain('text-destructive');
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(screen.queryByRole('button', { name: TEXT[locale].label })).toBeNull();
      const retry = screen.getByRole('button', { name: TEXT[locale].retry });
      expect(retry.querySelector('svg')).not.toBeNull();
      await userEvent.setup().click(retry);
      expect(onActivate).toHaveBeenCalledTimes(1);
    },
  );

  it('shows no alert unless it failed (AC-4)', () => {
    renderWithI18n(ui('pending'));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it('is centered and full width below sm (AC-2, NFR-006)', () => {
    const { container } = renderWithI18n(ui('idle'));

    expect(container.firstElementChild).toHaveClass('flex', 'flex-col', 'items-center', 'gap-2');
    expect(screen.getByRole('button')).toHaveClass('w-full', 'sm:w-auto');
  });
});
