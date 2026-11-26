import { act, render, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { showErrorToast } from './error-toast';
import { Toaster } from './toaster';

afterEach(async () => {
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

function renderToaster(locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <button type="button">Before</button>
      <Toaster />
    </I18nProvider>,
  );
}

describe('Toaster', () => {
  it.each([
    ['en', 'Notifications'],
    ['uk', 'Сповіщення'],
  ] as const)(
    'has a polite %s region named exactly "%s" before any toast (AC-4, AC-5)',
    (locale, name) => {
      renderToaster(locale);

      const region = screen.getByRole('region', { name });
      expect(region).toHaveAttribute('aria-live', 'polite');
      expect(region).toHaveAccessibleName(name);
      expect(toast.getToasts()).toHaveLength(0);
    },
  );

  it('shows toasts at the top right with the header offsets on desktop and mobile (AC-1)', async () => {
    renderToaster();

    act(() => {
      showErrorToast({ tone: 'destructive', title: 'Oops' });
    });
    await screen.findByText('Oops');

    const list = document.querySelector('[data-sonner-toaster]') as HTMLElement;
    expect(list).toHaveAttribute('data-y-position', 'top');
    expect(list).toHaveAttribute('data-x-position', 'right');
    expect(list.style.getPropertyValue('--offset-top')).toBe('4rem');
    expect(list.style.getPropertyValue('--offset-right')).toBe('1rem');
    expect(list.style.getPropertyValue('--mobile-offset-top')).toBe('4rem');
    expect(list.style.getPropertyValue('--mobile-offset-right')).toBe('1rem');
  });

  it('puts the toast title and description inside the polite region (AC-5)', async () => {
    renderToaster();

    act(() => {
      showErrorToast({ tone: 'warning', title: 'Too many', description: 'Wait a moment' });
    });

    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(await within(region).findByText('Too many')).toBeInTheDocument();
    expect(within(region).getByText('Wait a moment')).toBeInTheDocument();
    expect(region).toHaveAttribute('aria-live', 'polite');
  });

  it('never takes focus when a toast appears (AC-5)', async () => {
    renderToaster();
    screen.getByRole('button', { name: 'Before' }).focus();

    act(() => {
      showErrorToast({ tone: 'destructive', title: 'Oops' });
    });
    await screen.findByText('Oops');

    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  });

  it('keeps the Close button of a toast in the accessibility tree (AC-4)', async () => {
    renderToaster('uk');

    act(() => {
      showErrorToast({ tone: 'destructive', title: 'Помилка' });
    });
    await screen.findByText('Помилка');

    expect(screen.getByRole('button', { name: 'Закрити' })).toBeInTheDocument();
  });
});
