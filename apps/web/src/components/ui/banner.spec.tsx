import { render, screen, within } from '@testing-library/react';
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
});
