import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { EditPlanButton } from './edit-plan-button';

describe('EditPlanButton (US-06-03-web AC-5)', () => {
  it.each(['Edit Plan', 'Редагувати план'])(
    'is an enabled button of type button named %s, outline variant (AC-5)',
    (label) => {
      renderWithI18n(<EditPlanButton label={label} />);

      const button = screen.getByRole('button', { name: label });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toBeEnabled();
      expect(button).toHaveClass('border-input');
    },
  );

  it('does nothing when clicked, no action yet (C1)', async () => {
    renderWithI18n(<EditPlanButton label="Edit Plan" />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit Plan' }));

    expect(screen.getByRole('button', { name: 'Edit Plan' })).toBeEnabled();
  });
});
