import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { showErrorToast } from '@/components/ui/error-toast';
import { Toaster } from './index';

afterEach(async () => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, 'hidden');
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

describe('Toaster countdown pause (US-00-12-web AC-2, A1)', () => {
  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  // Sonner removes the node a frame (real time) and 200 ms after the dismissal.
  const gone = async (text: string) => {
    await tick(300);
    await waitFor(() => expect(screen.queryByText(text)).toBeNull(), { timeout: 3_000 });
  };

  async function tabToClose(user: ReturnType<typeof userEvent.setup>) {
    // Before, then sonner's own tab stop on the toast item, then Close.
    for (let step = 0; step < 4 && document.activeElement?.ariaLabel !== 'Close'; step += 1) {
      await user.tab();
    }
    expect(document.activeElement).toHaveAccessibleName('Close');
  }

  async function setup(titles: string[] = ['Failed']) {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderToaster();
    for (const title of titles) {
      act(() => {
        showErrorToast({ tone: 'destructive', title });
      });
    }
    await tick(50);
    return user;
  }

  it('pauses while the pointer is over the region and continues with the time left (AC-2, C2)', async () => {
    const user = await setup();
    await tick(4_000);

    await user.hover(screen.getByText('Failed'));
    await tick(30_000);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    await user.unhover(screen.getByText('Failed'));
    await tick(5_000);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    await tick(1_100);

    await gone('Failed');
  });

  it('pauses on keyboard focus of Close and resumes with the time left on blur (AC-2)', async () => {
    const user = await setup();
    await tick(4_000);

    await tabToClose(user);
    await tick(30_000);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    await user.tab();
    await tick(5_000);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    await tick(1_100);

    await gone('Failed');
  });

  it('stays paused when the pointer leaves while focus stays on Close (AC-2)', async () => {
    const user = await setup();
    await user.hover(screen.getByText('Failed'));
    await tabToClose(user);
    await user.unhover(screen.getByText('Failed'));
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();

    await tick(30_000);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    act(() => screen.getByRole('button', { name: 'Before' }).focus());
    await tick(10_100);

    await gone('Failed');
  });

  it('pauses every shown toast together and resumes each with its own time left (AC-2)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderToaster();
    act(() => {
      showErrorToast({ tone: 'destructive', title: 'Older' });
    });
    await tick(3_000);
    act(() => {
      showErrorToast({ tone: 'warning', title: 'Newer' });
    });
    await tick(50);

    await user.hover(screen.getByText('Newer'));
    await tick(30_000);
    expect(screen.getByText('Older')).toBeInTheDocument();
    expect(screen.getByText('Newer')).toBeInTheDocument();
    await user.unhover(screen.getByText('Newer'));
    await tick(6_500);
    expect(screen.getByText('Newer')).toBeInTheDocument();
    await tick(1_000);
    await gone('Older');

    await tick(2_500);
    await gone('Newer');
  });

  it('continues the other toast with its time left when the focused one is closed (AC-2, C3)', async () => {
    const user = await setup(['First', 'Second']);
    await tick(3_000);
    await tabToClose(user);
    await tick(20_000);

    await user.keyboard('{Enter}');
    await tick(300);
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1), {
      timeout: 3_000,
    });
    await tick(6_000);
    const left = screen.queryByText('First') ?? screen.queryByText('Second');
    expect(left).toBeInTheDocument();
    await tick(1_500);

    await waitFor(
      () => {
        expect(screen.queryByText('First')).toBeNull();
        expect(screen.queryByText('Second')).toBeNull();
      },
      { timeout: 3_000 },
    );
  });

  it('pauses while the tab is hidden and continues when it is visible again (A1)', async () => {
    await setup();
    await tick(4_000);
    let hidden = true;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await tick(30_000);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    hidden = false;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await tick(5_000);
    expect(screen.getByText('Failed')).toBeInTheDocument();
    await tick(1_100);

    await gone('Failed');
  });

  it('does not move focus when a toast appears or expires (AC-2)', async () => {
    await setup([]);
    screen.getByRole('button', { name: 'Before' }).focus();
    act(() => {
      showErrorToast({ tone: 'destructive', title: 'Failed' });
    });
    await tick(50);
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();

    await tick(10_100);
    await gone('Failed');

    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  });
});
