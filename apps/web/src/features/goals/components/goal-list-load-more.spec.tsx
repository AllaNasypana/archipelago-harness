import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalListLoadMore } from './goal-list-load-more';

const onActivate = vi.fn();
const TEXT = {
  en: {
    label: 'Load more',
    failed: "Couldn't load more goals.",
    retry: 'Try again',
    loading: 'Loading…',
  },
  uk: {
    label: 'Завантажити ще',
    failed: 'Не вдалося завантажити більше цілей.',
    retry: 'Спробувати ще раз',
    loading: 'Завантаження…',
  },
} as const;

beforeEach(() => {
  onActivate.mockReset();
});

describe('GoalListLoadMore', () => {
  it.each(['en', 'uk'] as const)(
    'idle: an enabled outline button named %s, no alert (AC-2)',
    (locale) => {
      renderWithI18n(<GoalListLoadMore state="idle" onActivate={onActivate} />, locale);

      const button = screen.getByRole('button', { name: TEXT[locale].label });
      expect(button).toBeEnabled();
      expect(button).not.toHaveAttribute('aria-busy');
      expect(button).not.toHaveAttribute('aria-disabled');
      expect(screen.queryByRole('alert')).toBeNull();
    },
  );

  it.each(['click', 'Enter', ' '])('activates once by %j (AC-2)', async (how) => {
    renderWithI18n(<GoalListLoadMore state="idle" onActivate={onActivate} />);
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
      renderWithI18n(<GoalListLoadMore state="pending" onActivate={onActivate} />, locale);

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

  it('blocked: aria-disabled with no spinner and no busy state, still focusable (AC-2)', async () => {
    renderWithI18n(<GoalListLoadMore state="blocked" onActivate={onActivate} />);

    const button = screen.getByRole('button', { name: TEXT.en.label });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button).not.toBeDisabled();
    expect(button.querySelector('svg')).toBeNull();
    await userEvent.setup().tab();
    expect(button).toHaveFocus();
  });

  it.each(['en', 'uk'] as const)(
    'failed: one alert line above Try again with a refresh icon, in %s (AC-4)',
    async (locale) => {
      renderWithI18n(<GoalListLoadMore state="failed" onActivate={onActivate} />, locale);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent(TEXT[locale].failed);
      expect(alert.className).toContain('text-destructive');
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(screen.queryByRole('button', { name: TEXT[locale].label })).toBeNull();
      const retry = screen.getByRole('button', { name: TEXT[locale].retry });
      expect(retry.querySelector('svg')).not.toBeNull();
      await userEvent.setup().click(retry);
      expect(onActivate).toHaveBeenCalledTimes(1);
    },
  );

  it('is centered and full width below sm (AC-6, NFR-006)', () => {
    const { container } = renderWithI18n(<GoalListLoadMore state="idle" onActivate={onActivate} />);

    expect(container.firstElementChild).toHaveClass('flex', 'flex-col', 'items-center', 'gap-2');
    expect(screen.getByRole('button')).toHaveClass('w-full', 'sm:w-auto');
  });
});
