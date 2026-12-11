import { renderHook } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { markFilterFocus, takeFilterFocus } from '@/lib/utils/pending-filter-focus';
import { usePageTitleFocus } from './use-page-title-focus';

const HREF = '/en/goals';
let title: HTMLHeadingElement;

beforeEach(() => {
  takeFilterFocus(HREF);
  title = document.createElement('h1');
  title.id = PAGE_TITLE_ID;
  title.tabIndex = -1;
  document.body.append(title);
});

afterEach(() => title.remove());

describe('usePageTitleFocus', () => {
  it('focuses the page title on mount when Clear marked its href (AC-4)', () => {
    markFilterFocus({ control: 'status', href: HREF });

    renderHook(() => usePageTitleFocus(HREF));

    expect(title).toHaveFocus();
  });

  it('focuses nothing without a mark (AC-4)', () => {
    renderHook(() => usePageTitleFocus(HREF));

    expect(document.body).toHaveFocus();
  });

  it('focuses nothing for a mark of another href, and drops it (AC-4, AC-3)', () => {
    markFilterFocus({ control: 'status', href: '/en/goals?status=active' });

    renderHook(() => usePageTitleFocus(HREF));

    expect(document.body).toHaveFocus();
    expect(takeFilterFocus('/en/goals?status=active')).toBeNull();
  });

  it('takes the mark once: a second mount focuses nothing (AC-4, AC-3)', () => {
    markFilterFocus({ control: 'status', href: HREF });
    renderHook(() => usePageTitleFocus(HREF));
    title.blur();

    renderHook(() => usePageTitleFocus(HREF));

    expect(document.body).toHaveFocus();
  });

  it('retakes the mark when the key changes, one mark per URL (AC-6c, D-04-15)', () => {
    const { rerender } = renderHook(({ key }) => usePageTitleFocus(HREF, key), {
      initialProps: { key: 'a=1' },
    });
    expect(title).not.toHaveFocus();

    markFilterFocus({ control: 'from', href: HREF });
    rerender({ key: 'a=2' });

    expect(title).toHaveFocus();
  });

  it('does not retake the mark while the key and href stay the same (AC-6c)', () => {
    const { rerender } = renderHook(({ key }) => usePageTitleFocus(HREF, key), {
      initialProps: { key: 'a=1' },
    });

    markFilterFocus({ control: 'from', href: HREF });
    rerender({ key: 'a=1' });

    expect(title).not.toHaveFocus();
    expect(takeFilterFocus(HREF)).toBe('from');
  });
});
