import { render, screen } from '@testing-library/react';
import { markFilterFocus, takeFilterFocus } from '@/lib/utils/pending-filter-focus';
import { useFilterFocus } from './use-filter-focus';

function Harness({ href }: { href: string }) {
  const rootRef = useFilterFocus(href);
  return (
    <div ref={rootRef}>
      <a href="#active" data-filter="view">
        Active
      </a>
      <a href="#archived" data-filter="view" aria-current="page">
        Archived
      </a>
      <button type="button" data-filter="status">
        Status
      </button>
      <button type="button" data-filter="from">
        From
      </button>
    </div>
  );
}

const HREF = '/en/goals';

beforeEach(() => {
  takeFilterFocus(HREF);
  takeFilterFocus('/en/contributions');
});

describe('useFilterFocus (AC-1, AC-6a, D-04-15)', () => {
  it('focuses the control of the mark for the rendered href, and takes the mark (AC-6a)', () => {
    markFilterFocus({ control: 'from', href: '/en/contributions' });

    render(<Harness href="/en/contributions" />);

    expect(screen.getByRole('button', { name: 'From' })).toHaveFocus();
    expect(takeFilterFocus('/en/contributions')).toBeNull();
  });

  it('focuses the selected pill for the view control, as the Goals List keeps it (AC-1)', () => {
    markFilterFocus({ control: 'view', href: HREF });

    render(<Harness href={HREF} />);

    expect(screen.getByRole('link', { name: 'Archived' })).toHaveFocus();
  });

  it('focuses nothing for a mark of another href (Back), and the mark is gone (AC-6a)', () => {
    markFilterFocus({ control: 'status', href: HREF });

    render(<Harness href="/en/goals?status=active" />);

    expect(document.body).toHaveFocus();
    expect(takeFilterFocus(HREF)).toBeNull();
  });

  it('focuses nothing without a mark (AC-6a)', () => {
    render(<Harness href={HREF} />);

    expect(document.body).toHaveFocus();
  });

  it('focuses the control when the href changes to the marked one (AC-1)', () => {
    const { rerender } = render(<Harness href="/en/goals?status=active" />);

    markFilterFocus({ control: 'status', href: HREF });
    rerender(<Harness href={HREF} />);

    expect(screen.getByRole('button', { name: 'Status' })).toHaveFocus();
  });
});
