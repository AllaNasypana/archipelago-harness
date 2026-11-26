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
});
