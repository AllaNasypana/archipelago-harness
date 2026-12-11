import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ErrorToast, dismissErrorToast, showErrorToast } from './index';
import { useErrorToast } from '@/hooks/use-error-toast';
import { Toaster } from '@/components/ui/toaster';

afterEach(async () => {
  vi.useRealTimers();
  act(() => {
    toast.dismiss();
  });
  await waitFor(() => expect(toast.getToasts()).toHaveLength(0));
});

function renderToaster(locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <Toaster />
    </I18nProvider>,
  );
}

const region = () => screen.getByRole('region', { name: 'Notifications' });

describe('ErrorToast', () => {
  it.each([
    ['en', 'Close'],
    ['uk', 'Закрити'],
  ] as const)('names the %s close button "%s" (AC-4)', (locale, name) => {
    renderWithI18n(<ErrorToast tone="destructive" title="Oops" onDismiss={vi.fn()} />, locale);

    expect(screen.getByRole('button', { name })).toHaveAttribute('type', 'button');
  });

  it.each([['{Enter}'], [' ']])('dismisses with the %j key (AC-4)', async (key) => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    renderWithI18n(<ErrorToast tone="destructive" title="Oops" onDismiss={onDismiss} />);

    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.keyboard(key);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('dismisses with a click (AC-4)', async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    renderWithI18n(<ErrorToast tone="warning" title="Wait" onDismiss={onDismiss} />);

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('shows the title, the optional description and a decorative icon (AC-4, AC-6)', () => {
    const { container, rerender } = renderWithI18n(
      <ErrorToast
        tone="warning"
        title="Too many"
        description="Wait a moment"
        onDismiss={vi.fn()}
      />,
    );

    expect(screen.getByText('Too many')).toBeInTheDocument();
    expect(screen.getByText('Wait a moment')).toBeInTheDocument();
    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
    container
      .querySelectorAll('svg')
      .forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));

    rerender(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <ErrorToast tone="destructive" title="Oops" onDismiss={vi.fn()} />
      </I18nProvider>,
    );
    expect(screen.queryByText('Wait a moment')).toBeNull();
  });

  it.each([
    ['destructive', 'border-destructive'],
    ['warning', 'border-warning'],
    ['info', 'border-info'],
  ] as const)('uses the %s tone border without relying on color alone (AC-4)', (tone, border) => {
    const { container } = renderWithI18n(
      <ErrorToast tone={tone} title="Message" onDismiss={vi.fn()} />,
    );

    expect(container.querySelector(`.${border}`)).not.toBeNull();
    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByText('Message')).toBeInTheDocument();
  });
});

describe('ErrorToast className (US-01-11-web AC-4, AC-5)', () => {
  const WIDTH = 'w-[min(calc(100vw-2rem),24rem)]';
  const box = (container: HTMLElement) =>
    container.querySelector('.border-destructive') as HTMLElement;

  it('merges className last so w-full replaces the fixed toast width; without it the box renders as before (AC-4)', () => {
    const withClass = renderWithI18n(
      <ErrorToast tone="destructive" title="Oops" className="w-full" onDismiss={vi.fn()} />,
    );
    expect(box(withClass.container)).toHaveClass('w-full', 'border-destructive', 'rounded-md');
    expect(box(withClass.container)).not.toHaveClass(WIDTH);
    withClass.unmount();

    const without = renderWithI18n(
      <ErrorToast tone="destructive" title="Oops" onDismiss={vi.fn()} />,
    );
    expect(box(without.container)).toHaveClass(WIDTH);
    expect(box(without.container)).not.toHaveClass('w-full');
  });
});

describe('ErrorToast info tone (US-01-08-web AC-2)', () => {
  it('uses the info surface and a decorative info-coloured icon with the title text', () => {
    const { container } = renderWithI18n(
      <ErrorToast tone="info" title="Your email is already verified." onDismiss={vi.fn()} />,
    );

    expect(container.querySelector('.bg-info-soft')).not.toBeNull();
    expect(container.querySelector('.border-info')).not.toBeNull();
    const icons = [...container.querySelectorAll('svg[aria-hidden="true"].text-info')];
    expect(icons).toHaveLength(1);
    expect(screen.getByText('Your email is already verified.')).toBeInTheDocument();
    expect(container.querySelector('.text-destructive')).toBeNull();
  });

  it('keeps the destructive and warning icons and colours unchanged (guards the tone map)', () => {
    const destructive = renderWithI18n(
      <ErrorToast tone="destructive" title="Oops" onDismiss={vi.fn()} />,
    );
    expect(destructive.container.querySelector('.border-destructive.bg-card')).not.toBeNull();
    expect(destructive.container.querySelector('svg.text-warning, svg.text-info')).toBeNull();
    destructive.unmount();

    const warning = renderWithI18n(<ErrorToast tone="warning" title="Wait" onDismiss={vi.fn()} />);
    expect(warning.container.querySelector('.border-warning.bg-warning-soft')).not.toBeNull();
    expect(warning.container.querySelector('svg.text-warning')).not.toBeNull();
  });

  it('is shown through showErrorToast with its own look', async () => {
    renderToaster();

    act(() => {
      showErrorToast({ tone: 'info', title: 'Notice' });
    });

    expect(await within(region()).findByText('Notice')).toBeInTheDocument();
    expect(region().querySelector('.border-info.bg-info-soft')).not.toBeNull();
    expect(toast.getToasts()).toHaveLength(1);
  });
});

describe('dismissErrorToast', () => {
  it('removes the toast of the given id', async () => {
    renderToaster();
    let id: ReturnType<typeof showErrorToast> | undefined;
    act(() => {
      id = showErrorToast({ tone: 'info', title: 'Notice' });
    });
    await screen.findByText('Notice');

    act(() => {
      dismissErrorToast(id as NonNullable<typeof id>);
    });

    await waitFor(() => expect(screen.queryByText('Notice')).toBeNull());
  });
});

describe('showErrorToast / dismissErrorToast', () => {
  it('shows a toast with its text inside the toast region (AC-4)', async () => {
    renderToaster();

    act(() => {
      showErrorToast({ tone: 'destructive', title: 'Oops', description: 'Try again' });
    });

    expect(await within(region()).findByText('Oops')).toBeInTheDocument();
    expect(within(region()).getByText('Try again')).toBeInTheDocument();
  });

  it('returns a distinct id for every call and keeps both toasts until one is dismissed (AC-5)', async () => {
    renderToaster();
    let first: ReturnType<typeof showErrorToast> | undefined;
    let second: ReturnType<typeof showErrorToast> | undefined;

    act(() => {
      first = showErrorToast({ tone: 'destructive', title: 'Same' });
      second = showErrorToast({ tone: 'destructive', title: 'Same' });
    });

    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(first).not.toBe(second);
    await waitFor(() => expect(toast.getToasts()).toHaveLength(2));
  });

  it('removes only the toast whose id is dismissed (AC-4)', async () => {
    renderToaster();
    let first: ReturnType<typeof showErrorToast> | undefined;
    act(() => {
      first = showErrorToast({ tone: 'destructive', title: 'First' });
    });
    await screen.findByText('First');
    act(() => {
      showErrorToast({ tone: 'destructive', title: 'Second' });
    });
    await screen.findByText('Second');

    act(() => {
      dismissErrorToast(first as NonNullable<typeof first>);
    });

    await waitFor(() => expect(screen.queryByText('First')).toBeNull());
    expect(screen.getByText('Second')).toBeInTheDocument();
  });

  it('closes from its own Close button (AC-4)', async () => {
    const user = userEvent.setup();
    renderToaster();
    act(() => {
      showErrorToast({ tone: 'destructive', title: 'Closable' });
    });
    await screen.findByText('Closable');

    await user.click(within(region()).getByRole('button', { name: 'Close' }));

    await waitFor(() => expect(screen.queryByText('Closable')).toBeNull());
  });
});

describe('toast lifetime (US-00-12-web AC-1)', () => {
  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  // Sonner removes the node a frame and 200 ms after the dismissal; the frame needs real time.
  const gone = async (text: string) => {
    await tick(300);
    await waitFor(() => expect(screen.queryByText(text)).toBeNull(), { timeout: 3_000 });
  };

  async function showFake(content: Parameters<typeof showErrorToast>[0]) {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderToaster();
    act(() => {
      showErrorToast(content);
    });
    await tick(50);
  }

  it.each([
    ['destructive', 'Failed'],
    ['warning', 'Slow down'],
    ['info', 'Your email is already verified.'],
  ] as const)('removes a %s toast by itself after 10 s, not before (AC-1)', async (tone, title) => {
    await showFake({ tone, title });

    await tick(9_000);
    expect(screen.getByText(title)).toBeInTheDocument();
    await tick(1_000);

    await gone(title);
  });

  it('is removed earlier by Close, and nothing is left to fire later (AC-1)', async () => {
    await showFake({ tone: 'destructive', title: 'Failed' });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await user.click(within(region()).getByRole('button', { name: 'Close' }));
    await gone('Failed');

    expect(vi.getTimerCount()).toBe(0);
  });

  it('gives a replacing toast its own full 10 s; the first timer does not touch it (AC-1)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    function Form() {
      const errorToast = useErrorToast();
      return (
        <button
          type="button"
          onClick={() => errorToast.show({ tone: 'destructive', title: 'Again' })}
        >
          Try
        </button>
      );
    }
    render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <Form />
        <Toaster />
      </I18nProvider>,
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole('button', { name: 'Try' }));
    await tick(6_000);
    await user.click(screen.getByRole('button', { name: 'Try' }));
    await tick(300);
    await waitFor(() => expect(screen.getAllByText('Again')).toHaveLength(1), { timeout: 3_000 });
    await tick(8_500);
    expect(screen.getByText('Again')).toBeInTheDocument();
    await tick(1_500);

    await gone('Again');
  });

  it('removes the toast of a form when the form unmounts (AC-1)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    function Form() {
      const errorToast = useErrorToast();
      return (
        <button
          type="button"
          onClick={() => errorToast.show({ tone: 'destructive', title: 'Bye' })}
        >
          Try
        </button>
      );
    }
    const { rerender } = render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <Form />
        <Toaster />
      </I18nProvider>,
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole('button', { name: 'Try' }));
    await tick(50);
    expect(screen.getByText('Bye')).toBeInTheDocument();

    rerender(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <Toaster />
      </I18nProvider>,
    );

    await gone('Bye');
  });

  it('never removes the inline ErrorToast by itself (AC-1)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onDismiss = vi.fn();
    renderWithI18n(<ErrorToast tone="destructive" title="Inline" onDismiss={onDismiss} />);

    await tick(60_000);

    expect(screen.getByText('Inline')).toBeInTheDocument();
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
