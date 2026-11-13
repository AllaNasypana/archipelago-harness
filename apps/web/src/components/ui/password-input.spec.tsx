import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { PasswordInput } from './password-input';

function setup(locale: 'en' | 'uk' = 'en') {
  const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault());
  const { container } = renderWithI18n(
    <form onSubmit={onSubmit}>
      <PasswordInput aria-label="Password" />
    </form>,
    locale,
  );
  const input = screen.getByLabelText('Password');
  return { user: userEvent.setup(), input, onSubmit, container };
}

const names = {
  en: { show: 'Show password', hide: 'Hide password' },
  uk: { show: 'Показати пароль', hide: 'Сховати пароль' },
} as const;

describe('PasswordInput', () => {
  it('hides the value by default (AC-2)', () => {
    const { input } = setup();

    expect(input).toHaveAttribute('type', 'password');
  });

  it.each(['en', 'uk'] as const)(
    'names the toggle in %s and flips the name (AC-2, AC-7)',
    async (locale) => {
      const { user, input } = setup(locale);

      const toggle = screen.getByRole('button', { name: names[locale].show });
      expect(toggle).toHaveAttribute('type', 'button');
      await user.click(toggle);

      expect(input).toHaveAttribute('type', 'text');
      expect(screen.getByRole('button', { name: names[locale].hide })).toBe(toggle);
      await user.click(toggle);
      expect(input).toHaveAttribute('type', 'password');
      expect(toggle).toHaveAccessibleName(names[locale].show);
    },
  );

  it('is reachable by Tab after the input (AC-2)', async () => {
    const { user, input } = setup();

    await user.tab();
    expect(input).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveFocus();
  });

  it.each([['{Enter}'], [' ']])(
    'toggles with the %j key, keeps focus, no submit (AC-2)',
    async (key) => {
      const { user, input, onSubmit } = setup();
      const toggle = screen.getByRole('button', { name: 'Show password' });

      toggle.focus();
      await user.keyboard(key);

      expect(input).toHaveAttribute('type', 'text');
      expect(toggle).toHaveFocus();
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it('a click does not submit and keeps focus on the button (AC-2)', async () => {
    const { user, onSubmit } = setup();
    const toggle = screen.getByRole('button', { name: 'Show password' });

    await user.click(toggle);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(toggle).toHaveFocus();
  });

  it('icons are decorative and the toggle has no aria-pressed (AC-2)', () => {
    const { container } = setup();

    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle).not.toHaveAttribute('aria-pressed');
    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
    icons.forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));
  });

  it('is fluid: input w-full min-w-0, no fixed pixel width (AC-5)', () => {
    const { input, container } = setup();

    expect(input).toHaveClass('w-full', 'min-w-0');
    container.querySelectorAll('*').forEach((element) => {
      expect(element.getAttribute('class') ?? '').not.toMatch(/\b(min-)?w-\[\d+px\]/);
    });
  });
});
