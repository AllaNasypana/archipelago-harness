import { createRef } from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { EditPlanButton } from './edit-plan-button';

describe('EditPlanButton (US-06-03-web AC-5)', () => {
  it.each(['Edit Plan', 'Редагувати план'])(
    'is an enabled button of type button named %s, outline variant (AC-5)',
    (label) => {
      renderWithI18n(<EditPlanButton label={label} onClick={vi.fn()} />);

      const button = screen.getByRole('button', { name: label });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toBeEnabled();
      expect(button).toHaveClass('border-input');
    },
  );

  it('calls onClick once when clicked and keeps the button enabled (US-06-07-web AC-1)', async () => {
    const onClick = vi.fn();
    renderWithI18n(<EditPlanButton label="Edit Plan" onClick={onClick} />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit Plan' }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Edit Plan' })).toBeEnabled();
  });

  it('takes a ref to its button, for the focus after Cancel (US-06-07-web AC-1)', () => {
    const ref = createRef<HTMLButtonElement>();
    renderWithI18n(<EditPlanButton label="Edit Plan" onClick={vi.fn()} ref={ref} />);

    expect(ref.current).toBe(screen.getByRole('button', { name: 'Edit Plan' }));
  });
});
