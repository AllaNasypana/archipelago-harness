import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { VersionPills } from '.';

describe('VersionPills (AC-2)', () => {
  it('presses the shown version and asks for the other one (AC-2)', async () => {
    const onSelect = vi.fn();
    renderWithI18n(
      <VersionPills current={2} original={1} isOriginal={false} onSelect={onSelect} />,
    );
    const current = screen.getByRole('button', { name: 'Current Plan v2' });
    const original = screen.getByRole('button', { name: 'Original Plan v1' });

    expect(current).toHaveAttribute('aria-pressed', 'true');
    expect(original).toHaveAttribute('aria-pressed', 'false');
    await userEvent.setup().click(original);

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(true);
  });
});
