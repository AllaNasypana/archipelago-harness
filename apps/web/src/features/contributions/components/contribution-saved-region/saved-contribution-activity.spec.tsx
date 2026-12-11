import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import {
  GOAL,
  IN_CURRENT_WEEK,
  Owner,
  OUTSIDE_DATES,
  PAGE,
  Reporter,
  setUrl,
  WEEK,
} from '@/test/saved-contribution-harness';
import { ContributionSavedLine } from './contribution-saved-line';

const nav = vi.hoisted(() => ({ pathname: '/en/contributions', search: '' }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const ENTRIES = { outside: OUTSIDE_DATES, inside: IN_CURRENT_WEEK };
const SAVED = /Contribution for .* saved\./;

function Page({ mode }: { mode: 'visible' | 'hidden' }) {
  return (
    <Activity mode={mode}>
      <Owner>
        <Reporter entries={ENTRIES} />
        <div role="status">
          <ContributionSavedLine locale="en" currentWeek={WEEK} />
        </div>
      </Owner>
    </Activity>
  );
}

beforeEach(() => {
  setUrl(nav, PAGE);
});
afterEach(() => {
  window.history.replaceState({}, '', '/');
});

describe('the saved line under Activity (AC-5, pattern 10a)', () => {
  it('does not come back when the page is hidden and shown again with the same URL (leaving and returning, a locale switch and back) (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = render(<Page mode="visible" />);
    await user.click(screen.getByRole('button', { name: 'save outside' }));
    expect(screen.getByText(SAVED)).toBeInTheDocument();

    view.rerender(<Page mode="hidden" />);
    view.rerender(<Page mode="visible" />);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('shows a save made after coming back (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = render(<Page mode="visible" />);
    await user.click(screen.getByRole('button', { name: 'save outside' }));
    view.rerender(<Page mode="hidden" />);
    view.rerender(<Page mode="visible" />);

    await user.click(screen.getByRole('button', { name: 'save outside' }));

    expect(screen.getByText(SAVED)).toBeInTheDocument();
  });

  it('keeps the line while the page stays visible and a render happens with the same URL (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = render(<Page mode="visible" />);
    await user.click(screen.getByRole('button', { name: 'save outside' }));

    view.rerender(<Page mode="visible" />);

    expect(screen.getByText(SAVED)).toBeInTheDocument();
  });

  it('removes the line when the search changes while the page stays visible (AC-5)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const view = render(<Page mode="visible" />);
    await user.click(screen.getByRole('button', { name: 'save outside' }));

    setUrl(nav, PAGE, `goalId=${GOAL}`);
    view.rerender(<Page mode="visible" />);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
