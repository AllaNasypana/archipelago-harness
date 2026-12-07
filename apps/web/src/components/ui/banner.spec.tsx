import { render, screen, within } from '@testing-library/react';
import Link from 'next/link';
import { Banner } from './banner';

describe('Banner', () => {
  it('is a status with an h2 title and the description (AC-2)', () => {
    render(<Banner title="This project is archived" description="It is read-only." />);

    const status = screen.getByRole('status');
    expect(
      within(status).getByRole('heading', { level: 2, name: 'This project is archived' }),
    ).toBeVisible();
    expect(within(status).getByText('It is read-only.')).toBeVisible();
  });

  it('hides its icon from assistive technology and offers no control (AC-2)', () => {
    render(<Banner title="T" description="D" />);

    const icons = screen.getByRole('status').querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('keeps the info tone and the status role by default (AC-4)', () => {
    render(<Banner title="T" description="D" />);

    expect(screen.getByRole('status')).toHaveClass('border-info', 'bg-info-soft');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the warning tone as an alert with a hidden warning icon (AC-4)', () => {
    render(<Banner tone="warning" title="Changed" description="Reloaded" />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('border-warning', 'bg-warning-soft');
    expect(alert).not.toHaveClass('border-info');
    expect(within(alert).getByRole('heading', { level: 2, name: 'Changed' })).toBeVisible();
    expect(within(alert).getByText('Reloaded')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
    for (const icon of alert.querySelectorAll('svg')) {
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
    expect(alert.querySelector('svg')).toHaveClass('text-warning');
  });

  it('shows the destructive tone as an alert with a hidden destructive icon (AC-3)', () => {
    render(<Banner tone="destructive" title="Couldn't archive the project. Try again." />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('border-destructive', 'bg-card');
    expect(alert).not.toHaveClass('border-info', 'border-warning');
    expect(
      within(alert).getByRole('heading', {
        level: 2,
        name: "Couldn't archive the project. Try again.",
      }),
    ).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
    const icon = alert.querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveClass('text-destructive');
  });

  it('renders no description paragraph when none is given (AC-3)', () => {
    render(<Banner tone="destructive" title="Title only" />);

    expect(screen.getByRole('alert').querySelector('p')).toBeNull();
  });

  it('renders an action under the description, after it (AC-3)', () => {
    render(<Banner title="T" description="D" action={<Link href="/x">Go to the project</Link>} />);

    const link = screen.getByRole('link', { name: 'Go to the project' });
    const description = screen.getByText('D');
    expect(screen.getByRole('status')).toContainElement(link);
    expect(
      description.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(link.parentElement).toHaveClass('mt-2');
  });

  it('renders no action wrapper when none is given (AC-3)', () => {
    render(<Banner title="T" description="D" />);

    expect(screen.getByRole('status').querySelector('.mt-2')).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('wraps an unbroken word in the title and the description (AC-3, AC-5)', () => {
    render(<Banner title={'T'.repeat(120)} description={'D'.repeat(120)} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('wrap-anywhere');
    expect(screen.getByText('D'.repeat(120))).toHaveClass('wrap-anywhere');
  });

  it('puts an id on the root so a control can be described by it (US-03-07-web AC-4)', () => {
    render(<Banner id="banner-1" title="T" description="D" />);

    expect(screen.getByRole('status')).toHaveAttribute('id', 'banner-1');
  });

  it('has no id by default (US-03-07-web AC-4)', () => {
    render(<Banner title="T" description="D" />);

    expect(screen.getByRole('status')).not.toHaveAttribute('id');
  });
});
