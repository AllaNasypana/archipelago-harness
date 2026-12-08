import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';
import { GoalClearFiltersLink } from './goal-clear-filters-link';

vi.mock('next/link', () => ({
  default: ({
    scroll,
    onClick,
    children,
    ...rest
  }: {
    scroll?: boolean;
    onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
    children: React.ReactNode;
  }) => (
    <a
      {...rest}
      data-scroll={String(scroll)}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
      }}
    >
      {children}
    </a>
  ),
}));

const HREF = '/en/goals';
const newUser = () => userEvent.setup({ pointerEventsCheck: 0 });

function renderLink() {
  return render(
    <GoalClearFiltersLink href={HREF} variant="ghost">
      Clear filters
    </GoalClearFiltersLink>,
  );
}

beforeEach(() => {
  takeGoalFilterFocus(HREF);
});

describe('GoalClearFiltersLink', () => {
  it('is a link to its href with its children (AC-1)', () => {
    renderLink();

    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute('href', HREF);
  });

  it('passes scroll={false} to Link so the page does not jump (AC-1)', () => {
    renderLink();

    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute(
      'data-scroll',
      'false',
    );
  });

  it('marks the Status focus for its href on a pointer click, once (AC-1, AC-3)', async () => {
    renderLink();

    await newUser().click(screen.getByRole('link', { name: 'Clear filters' }));

    expect(takeGoalFilterFocus(HREF)).toBe('status');
    expect(takeGoalFilterFocus(HREF)).toBeNull();
  });

  it('marks the Status focus for the href on Enter (AC-1)', async () => {
    const user = newUser();
    renderLink();

    await user.tab();
    await user.keyboard('{Enter}');

    expect(takeGoalFilterFocus(HREF)).toBe('status');
  });

  it.each(['Meta', 'Control', 'Shift', 'Alt'])(
    'marks nothing on a %s-click (AC-1)',
    async (key) => {
      const user = newUser();
      renderLink();

      await user.keyboard(`{${key}>}`);
      await user.click(screen.getByRole('link', { name: 'Clear filters' }));
      await user.keyboard(`{/${key}}`);

      expect(takeGoalFilterFocus(HREF)).toBeNull();
    },
  );

  it('marks nothing on a middle click (AC-1)', async () => {
    renderLink();

    await newUser().pointer({
      keys: '[MouseMiddle]',
      target: screen.getByRole('link', { name: 'Clear filters' }),
    });

    expect(takeGoalFilterFocus(HREF)).toBeNull();
  });
});
