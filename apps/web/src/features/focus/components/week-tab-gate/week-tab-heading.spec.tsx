import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { WeekTabHeading } from './week-tab-heading';

describe('WeekTabHeading (US-06-03-web AC-1, AC-5)', () => {
  it.each([
    ['en', 'Weekly Plan'],
    ['uk', 'Тижневий план'],
  ] as const)(
    'names the h2 by the title alone in %s, badges outside it (AC-1)',
    (locale, title) => {
      renderWithI18n(
        <WeekTabHeading
          title={title}
          badges={<span className="badge">Current v2</span>}
          action={<button type="button">Act</button>}
        />,
        locale,
      );

      const heading = screen.getByRole('heading', { level: 2, name: title });
      expect(heading).toHaveAttribute('id', WEEK_TAB_TITLE_ID);
      expect(heading).not.toContainElement(screen.getByText('Current v2'));
      expect(heading).not.toContainElement(screen.getByRole('button', { name: 'Act' }));
    },
  );

  it('puts the badges beside the h2 and the action after them (AC-1, AC-5)', () => {
    renderWithI18n(
      <WeekTabHeading
        title="Weekly Plan"
        badges={<span>Current v2</span>}
        action={<button type="button">Act</button>}
      />,
    );

    const heading = screen.getByRole('heading', { level: 2 });
    const badge = screen.getByText('Current v2');
    const action = screen.getByRole('button', { name: 'Act' });
    expect(heading.parentElement).toContainElement(badge);
    expect(heading.compareDocumentPosition(badge) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(badge.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the count beside the one h2, outside it, in a split row (US-06-10-web AC-1)', () => {
    const { container } = renderWithI18n(
      <WeekTabHeading title="Version History" count={<p>2 versions</p>} />,
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Version History' });
    const count = screen.getByText('2 versions');
    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(heading).not.toContainElement(count);
    expect(heading.compareDocumentPosition(count) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector('.split-row')).toContainElement(count);
    expect(container.querySelector('.split-row')).toContainElement(heading);
  });

  it('keeps the row as before without a count (US-06-10-web AC-1)', () => {
    const { container } = renderWithI18n(<WeekTabHeading title="Weekly Plan" />);

    expect(container.querySelector('.split-row')).toBeNull();
    expect(container.querySelector('.section-heading-row')).toBeInTheDocument();
  });

  it('shows only the h2 without badges and action (AC-1)', () => {
    const { container } = renderWithI18n(<WeekTabHeading title="Version History" />);

    expect(screen.getByRole('heading', { level: 2, name: 'Version History' })).toBeVisible();
    expect(container.querySelectorAll('h2')).toHaveLength(1);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
