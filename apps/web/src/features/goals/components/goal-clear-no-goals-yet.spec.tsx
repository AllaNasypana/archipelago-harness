import { render } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { TestProviders } from '@/test/render-with-i18n';
import { markGoalFilterFocus, takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';
import { GoalFilterBar } from './goal-filter-bar';
import { GoalListEmptyFocus } from './goal-list-empty-focus';

let search = 'status=active';
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
  useRouter: () => ({ push: vi.fn() }),
}));

const HREF = '/en/goals';

beforeEach(() => takeGoalFilterFocus(HREF));

describe('Clear filters from a filtered list to "No goals yet" (AC-4, F5)', () => {
  it('lands on the title, the unmounted bar never takes the mark first (AC-4)', () => {
    const title = document.createElement('h1');
    title.id = PAGE_TITLE_ID;
    title.tabIndex = -1;
    document.body.append(title);
    search = 'status=active';
    const { rerender } = render(
      <TestProviders>
        <GoalFilterBar projects={[]} />
      </TestProviders>,
    );
    markGoalFilterFocus({ control: 'status', href: HREF });

    // The navigation commit: the gate returns null (no bar), the empty part mounts, the URL is clean.
    search = '';
    rerender(
      <TestProviders>
        {null}
        <GoalListEmptyFocus clearHref={HREF} />
      </TestProviders>,
    );

    expect(title).toHaveFocus();
    title.remove();
  });
});
