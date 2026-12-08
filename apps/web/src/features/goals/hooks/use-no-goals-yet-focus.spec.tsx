import { renderHook } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { markGoalFilterFocus, takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';
import { useNoGoalsYetFocus } from './use-no-goals-yet-focus';

const HREF = '/en/goals';
let title: HTMLHeadingElement;

beforeEach(() => {
  takeGoalFilterFocus(HREF);
  title = document.createElement('h1');
  title.id = PAGE_TITLE_ID;
  title.tabIndex = -1;
  document.body.append(title);
});

afterEach(() => title.remove());

describe('useNoGoalsYetFocus', () => {
  it('focuses the page title on mount when Clear marked its href (AC-4)', () => {
    markGoalFilterFocus({ control: 'status', href: HREF });

    renderHook(() => useNoGoalsYetFocus(HREF));

    expect(title).toHaveFocus();
  });

  it('focuses nothing without a mark (AC-4)', () => {
    renderHook(() => useNoGoalsYetFocus(HREF));

    expect(document.body).toHaveFocus();
  });

  it('focuses nothing for a mark of another href, and drops it (AC-4, AC-3)', () => {
    markGoalFilterFocus({ control: 'status', href: '/en/goals?status=active' });

    renderHook(() => useNoGoalsYetFocus(HREF));

    expect(document.body).toHaveFocus();
    expect(takeGoalFilterFocus('/en/goals?status=active')).toBeNull();
  });

  it('takes the mark once: a second mount focuses nothing (AC-4, AC-3)', () => {
    markGoalFilterFocus({ control: 'status', href: HREF });
    renderHook(() => useNoGoalsYetFocus(HREF));
    title.blur();

    renderHook(() => useNoGoalsYetFocus(HREF));

    expect(document.body).toHaveFocus();
  });
});
