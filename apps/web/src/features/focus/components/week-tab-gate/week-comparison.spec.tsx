import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { TestProviders } from '@/test/render-with-i18n';
import { WeekComparison } from './week-comparison';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
}));

const CURRENT = { number: 2, body: <p>Current body</p> };
const ORIGINAL = { number: 1, body: <p>Original body</p> };
const NAMES = {
  en: { group: 'Plan version to compare', current: 'Current v2', original: 'Original v1' },
  uk: {
    group: 'Версія плану для порівняння',
    current: 'Поточний v2',
    original: 'Початковий v1',
  },
} as const;

function wrap(props: Partial<ComponentProps<typeof WeekComparison>>, locale: 'en' | 'uk' = 'en') {
  return (
    <TestProviders locale={locale}>
      <WeekComparison title="Planned vs Actual" current={CURRENT} original={ORIGINAL} {...props} />
    </TestProviders>
  );
}

beforeEach(() => {
  router.push.mockReset();
  router.replace.mockReset();
});

describe('WeekComparison (US-06-11-web AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the h2, a group of two pills with Current pressed and the Current body in %s (AC-2)',
    (locale) => {
      render(wrap({}, locale));

      const names = NAMES[locale];
      expect(screen.getByRole('heading', { level: 2, name: 'Planned vs Actual' })).toBeVisible();
      expect(screen.getByRole('group', { name: names.group })).toBeVisible();
      expect(screen.getByRole('button', { name: names.current })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(screen.getByRole('button', { name: names.original })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      expect(screen.getByText('Current body')).toBeVisible();
      expect(screen.queryByText('Original body')).toBeNull();
    },
  );

  it('shows the Original body on a press, moves aria-pressed and keeps the focus on the pill (AC-2)', async () => {
    render(wrap({}));
    const original = screen.getByRole('button', { name: 'Original v1' });

    await userEvent.setup().click(original);

    expect(screen.getByText('Original body')).toBeVisible();
    expect(screen.queryByText('Current body')).toBeNull();
    expect(original).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Current v2' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(original).toHaveFocus();
  });

  it('changes nothing when the pressed pill is pressed again (AC-2)', async () => {
    const user = userEvent.setup();
    render(wrap({}));
    await user.click(screen.getByRole('button', { name: 'Original v1' }));

    await user.click(screen.getByRole('button', { name: 'Original v1' }));

    expect(screen.getByText('Original body')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Original v1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('goes back to Current on its pill (AC-2)', async () => {
    const user = userEvent.setup();
    render(wrap({}));
    await user.click(screen.getByRole('button', { name: 'Original v1' }));

    await user.click(screen.getByRole('button', { name: 'Current v2' }));

    expect(screen.getByText('Current body')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Current v2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('does not navigate or change the URL on a press (AC-2)', async () => {
    const user = userEvent.setup();
    const href = window.location.href;
    render(wrap({}));

    await user.click(screen.getByRole('button', { name: 'Original v1' }));
    await user.click(screen.getByRole('button', { name: 'Current v2' }));

    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(window.location.href).toBe(href);
  });

  it('shows no pills and the Current body when there is no Original to choose (AC-2)', () => {
    render(wrap({ original: null }));

    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Current body')).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: 'Planned vs Actual' })).toBeVisible();
  });

  it('opens another week on Current again when its key changes (AC-2)', async () => {
    const { rerender } = render(<div key="w1">{wrap({})}</div>);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Original v1' }));
    expect(screen.getByText('Original body')).toBeVisible();

    rerender(<div key="w2">{wrap({})}</div>);

    expect(screen.getByText('Current body')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Current v2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
