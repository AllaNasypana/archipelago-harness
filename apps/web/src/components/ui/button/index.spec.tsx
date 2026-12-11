import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { Button } from './index';
import { buttonVariants } from '@/components/ui/button-variants';

describe('Button', () => {
  it('shows spinner, keeps the label and announces loading (AC-4)', () => {
    const { container } = renderWithI18n(<Button isLoading>Save</Button>);

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveTextContent('Save');
    const hidden = Array.from(container.querySelectorAll('svg[aria-hidden="true"]'));
    expect(hidden).toHaveLength(1);
    const srText = screen.getByText('Loading…');
    expect(srText).toHaveClass('sr-only');
  });

  it('announces loading in uk (AC-4, AC-7)', () => {
    renderWithI18n(<Button isLoading>Зберегти</Button>, 'uk');

    expect(screen.getByText('Завантаження…')).toHaveClass('sr-only');
  });

  it('idle: no aria-busy, no spinner, no sr-only text (AC-4)', () => {
    const { container } = renderWithI18n(<Button>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeEnabled();
    expect(button).not.toHaveAttribute('aria-busy');
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.queryByText('Loading…')).toBeNull();
  });

  it('disabled alone does not add aria-busy (AC-4)', () => {
    renderWithI18n(<Button disabled>Save</Button>);

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).not.toHaveAttribute('aria-busy');
  });

  it('a click on a loading submit button does not submit the form (AC-4)', async () => {
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault());
    const user = userEvent.setup();
    renderWithI18n(
      <form onSubmit={onSubmit}>
        <Button type="submit" isLoading>
          Save
        </Button>
      </form>,
    );

    await user.click(screen.getByRole('button'));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('Enter in a text field does not submit while the submit button is loading (AC-4)', async () => {
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault());
    const user = userEvent.setup();
    renderWithI18n(
      <form onSubmit={onSubmit}>
        <input aria-label="Name" />
        <Button type="submit" isLoading>
          Save
        </Button>
      </form>,
    );

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x{Enter}');

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('an idle submit button submits once (AC-4)', async () => {
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault());
    const user = userEvent.setup();
    renderWithI18n(
      <form onSubmit={onSubmit}>
        <Button type="submit">Save</Button>
      </form>,
    );

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('gives default and outline buttons a shadow, ghost and icon none (US-00-05-web AC-3)', () => {
    renderWithI18n(
      <>
        <Button>Default</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button size="icon" aria-label="Icon" />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Default' })).toHaveClass('shadow-sm');
    expect(screen.getByRole('button', { name: 'Outline' })).toHaveClass('shadow-sm');
    expect(screen.getByRole('button', { name: 'Ghost' }).className).not.toMatch(/shadow/);
    expect(screen.getByRole('button', { name: 'Icon' }).className).not.toMatch(/shadow/);
  });

  it('draws the outline variant with the 3:1 input border on a card (US-00-05-web AC-3)', () => {
    renderWithI18n(<Button variant="outline">Outline</Button>);

    expect(screen.getByRole('button')).toHaveClass(
      'border',
      'border-input',
      'bg-card',
      'text-foreground',
    );
  });
  describe('keepFocus (US-01-09-web AC-4, AC-5)', () => {
    it.each([
      ['disabled', { disabled: true }],
      ['isLoading', { isLoading: true }],
    ])('uses aria-disabled instead of the native disabled for %s', (_name, props) => {
      renderWithI18n(
        <Button keepFocus {...props}>
          Save
        </Button>,
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toBeDisabled();
    });

    it('still receives focus while aria-disabled', async () => {
      const user = userEvent.setup();
      renderWithI18n(
        <Button keepFocus disabled>
          Save
        </Button>,
      );

      await user.tab();

      expect(screen.getByRole('button')).toHaveFocus();
    });

    it('keeps aria-busy, the spinner and the sr-only text for isLoading', () => {
      const { container } = renderWithI18n(
        <Button keepFocus isLoading>
          Save
        </Button>,
      );

      expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
      expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(1);
      expect(screen.getByText('Loading…')).toHaveClass('sr-only');
    });

    it('is enabled without aria-disabled when neither disabled nor loading', () => {
      renderWithI18n(<Button keepFocus>Save</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeEnabled();
      expect(button).not.toHaveAttribute('aria-disabled');
    });
  });
});

describe('Button destructive variant (US-04-08-web AC-3, D-04-05)', () => {
  it('is a filled destructive surface with primary-foreground text and a darker hover and pressed surface', () => {
    renderWithI18n(<Button variant="destructive">Delete</Button>);

    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass(
      'bg-destructive',
      'text-primary-foreground',
      'hover:bg-destructive-active',
      'active:bg-destructive-active',
    );
  });

  it('has the shadow of the default variant at size default and none as an icon (AC-3)', () => {
    expect(buttonVariants({ variant: 'destructive' }).split(' ')).toContain('shadow-sm');
    expect(buttonVariants({ variant: 'destructive', size: 'icon' }).split(' ')).not.toContain(
      'shadow-sm',
    );
  });

  it('leaves default and danger as they are (AC-3)', () => {
    expect(buttonVariants({ variant: 'danger' })).toContain('text-destructive');
    expect(buttonVariants({ variant: 'danger' })).not.toContain('bg-destructive');
    expect(buttonVariants({ variant: 'default' })).toContain('bg-primary');
  });
});
