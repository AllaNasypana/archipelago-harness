import { render } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { markFilterFocus, takeFilterFocus } from '@/lib/utils/pending-filter-focus';
import { ContributionClearFocus } from './contribution-clear-focus';

let search = '';
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
}));

const HREF = '/en/contributions';
let title: HTMLHeadingElement;

beforeEach(() => {
  search = '';
  takeFilterFocus(HREF);
  title = document.createElement('h1');
  title.id = PAGE_TITLE_ID;
  title.tabIndex = -1;
  document.body.append(title);
});
afterEach(() => title.remove());

describe('ContributionClearFocus (AC-6c, D-04-15)', () => {
  it('renders nothing (AC-6c)', () => {
    const { container } = render(<ContributionClearFocus locale="en" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('moves the focus to the page title when Clear marked the cleared href (AC-6c)', () => {
    markFilterFocus({ control: 'from', href: HREF });

    render(<ContributionClearFocus locale="en" />);

    expect(title).toHaveFocus();
  });

  it('focuses nothing without a mark, or for a mark of another href (AC-6c)', () => {
    render(<ContributionClearFocus locale="en" />);
    markFilterFocus({ control: 'from', href: '/uk/contributions' });
    render(<ContributionClearFocus locale="en" />);

    expect(document.body).toHaveFocus();
  });

  it('retakes the mark when the search changes while it stays mounted (AC-6c)', () => {
    const { rerender } = render(<ContributionClearFocus locale="en" />);
    expect(title).not.toHaveFocus();

    markFilterFocus({ control: 'from', href: HREF });
    search = 'goalId=x';
    rerender(<ContributionClearFocus locale="en" />);

    expect(title).toHaveFocus();
  });
});
