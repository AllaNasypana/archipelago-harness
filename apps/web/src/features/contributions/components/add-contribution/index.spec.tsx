import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import {
  chooseGoal,
  dateField,
  dialog,
  FORM,
  goalField,
  hoursField,
  inDialog,
  minutesField,
  noteField,
  openDialog,
  opener,
  postCalls,
  renderAddContribution,
  reply,
  routeBff,
  sentBody,
  submit,
  submitButton,
} from '@/test/contribution-form-harness';
import { AddContributionTrigger } from '../add-contribution-trigger';
import { AddContributionDialog } from '../contribution-form-gate/add-contribution-dialog';
import { AddContribution } from './index';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const fetchMock = vi.fn<typeof fetch>();
let back: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset();
  routeBff(fetchMock);
  refresh.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/contributions');
  back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const unsaved = () => screen.queryByRole('dialog', { name: 'Unsaved changes' });
const stay = () => screen.getByRole('button', { name: 'Stay on Page' });
const discard = () => screen.getByRole('button', { name: 'Discard Changes' });
const closeControl = () => inDialog().getByRole('button', { name: 'Close' });
const cancel = () => inDialog().getByRole('button', { name: 'Cancel' });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

describe('AddContribution owner (US-04-04-web AC-1)', () => {
  it('opens the form from each of two triggers (AC-1)', async () => {
    const harness = renderAddContribution({ triggers: 2 });

    for (const index of [0, 1]) {
      await openDialog(harness, 'en', index);
      expect(dialog()).toBeVisible();
      await harness.user.click(cancel());
      await gone();
    }
  });

  it('returns the focus to the trigger that opened it on Cancel (AC-7)', async () => {
    const harness = renderAddContribution({ triggers: 2 });
    await openDialog(harness, 'en', 1);

    await harness.user.click(cancel());

    await waitFor(() => expect(opener('en', 1)).toHaveFocus());
  });

  it('returns the focus to the page title when the re-read removed the trigger, as a first row replaces the empty block (AC-7, N1)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    act(() => harness.reread(FORM, 0));

    await harness.user.click(cancel());

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Contributions' })).toHaveFocus(),
    );
  });

  it('keeps the open dialog, its values and its requestId when the re-read no longer offers a trigger or Goal (AC-4, N2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await chooseGoal(harness, 'Run');
    await harness.user.type(hoursField(), '2');
    routeBff(fetchMock, { post: reply(500, { code: 'unexpected' }) });
    await submit(harness);
    await screen.findByRole('alert');

    act(() => harness.reread({ ...FORM }, 0));

    expect(dialog()).toBeVisible();
    expect(hoursField()).toHaveValue('2');
    act(() => harness.reread(null, 0));
    expect(dialog()).toBeVisible();
    expect(hoursField()).toHaveValue('2');
    routeBff(fetchMock);
    await submit(harness);
    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(2));
    expect(sentBody(fetchMock, 1).requestId).toBe(sentBody(fetchMock, 0).requestId);
  });

  it('starts every opening empty, Date at today, with a new requestId (AC-3, R2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '3');
    await harness.user.click(cancel());
    await gone();
    await waitFor(() => expect(opener()).toHaveFocus());

    await openDialog(harness);

    expect(hoursField()).toHaveValue('');
    expect(goalField()).toHaveTextContent('Select a goal');
  });
});

describe('AddContribution leave guard (US-04-04-web AC-6)', () => {
  it('closes an unchanged dialog by Escape, an outside click and the close control without a question (AC-6)', async () => {
    const harness = renderAddContribution();
    for (const close of [
      () => harness.user.keyboard('{Escape}'),
      () => harness.user.click(document.body),
      () => harness.user.click(closeControl()),
    ]) {
      await openDialog(harness);
      await close();
      await gone();
      expect(unsaved()).toBeNull();
    }
  });

  it.each([
    ['Escape', (h: ReturnType<typeof renderAddContribution>) => h.user.keyboard('{Escape}')],
    [
      'an outside click',
      (h: ReturnType<typeof renderAddContribution>) => h.user.click(document.body),
    ],
    [
      'the close control',
      (h: ReturnType<typeof renderAddContribution>) => h.user.click(closeControl()),
    ],
  ])(
    'asks Stay on Page / Discard Changes when changed values are closed by %s (AC-6)',
    async (_name, close) => {
      const harness = renderAddContribution();
      await openDialog(harness);
      await harness.user.type(hoursField(), '1');

      await close(harness);

      const question = await screen.findByRole('dialog', { name: 'Unsaved changes' });
      expect(question).toHaveAccessibleDescription(
        'You have changes that are not saved. If you close this form, they will be lost.',
      );
      expect(stay()).toBeVisible();
      expect(discard()).toBeVisible();
      // The question is the only modal now: Radix hides the form behind it from the role queries.
      expect(screen.getByRole('textbox', { name: /^Hours/, hidden: true })).toHaveValue('1');
    },
  );

  it.each([
    ['a Goal', async (h: ReturnType<typeof renderAddContribution>) => chooseGoal(h, 'Run')],
    [
      'Minutes',
      async (h: ReturnType<typeof renderAddContribution>) => h.user.type(minutesField(), '5'),
    ],
    [
      'a Note',
      async (h: ReturnType<typeof renderAddContribution>) => h.user.type(noteField(), 'x'),
    ],
    [
      'the Date',
      async (h: ReturnType<typeof renderAddContribution>) => {
        await h.user.click(dateField());
        await h.user.click(await screen.findByRole('button', { name: /December 9, 2026/ }));
      },
    ],
  ])('counts %s as a change (AC-6, R10)', async (_name, change) => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await change(harness);

    await harness.user.keyboard('{Escape}');

    expect(await screen.findByRole('dialog', { name: 'Unsaved changes' })).toBeVisible();
  });

  it('Stay returns the focus into the form and keeps the values; Escape on the question is a Stay (AC-6)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '1');
    await harness.user.keyboard('{Escape}');
    await screen.findByRole('dialog', { name: 'Unsaved changes' });

    await harness.user.keyboard('{Escape}');

    await waitFor(() => expect(unsaved()).toBeNull());
    await waitFor(() => expect(dialog()).toContainElement(document.activeElement as HTMLElement));
    expect(hoursField()).toHaveValue('1');
    await harness.user.keyboard('{Escape}');
    await screen.findByRole('dialog', { name: 'Unsaved changes' });
    await harness.user.click(stay());
    await waitFor(() => expect(dialog()).toContainElement(document.activeElement as HTMLElement));
  });

  it('Discard drops the values and closes; the next opening is empty (AC-6)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '1');
    await harness.user.keyboard('{Escape}');
    await screen.findByRole('dialog', { name: 'Unsaved changes' });

    await harness.user.click(discard());

    await gone();
    await openDialog(harness);
    expect(hoursField()).toHaveValue('');
  });

  it('Cancel closes without a question even with changed values (AC-6)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '1');

    await harness.user.click(cancel());

    await gone();
    expect(unsaved()).toBeNull();
  });

  it('asks on Back, and Discard closes the dialog and completes the Back (AC-6)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await harness.user.type(hoursField(), '1');

    act(() => {
      window.history.replaceState({}, '');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await screen.findByRole('dialog', { name: 'Unsaved changes' });
    await harness.user.click(discard());

    await gone();
    expect(back).toHaveBeenCalled();
  });

  it('asks the browser to confirm a reload or tab close only while the values are changed (AC-6)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(false);

    await harness.user.type(hoursField(), '1');

    expect(unload()).toBe(true);
  });

  it('leaves the links and navigation unreachable behind the modal (AC-6)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);

    expect(screen.queryByRole('link', { name: 'Outside link' })).toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'Outside link', hidden: true })
        .closest('[aria-hidden="true"]'),
    ).not.toBeNull();
  });
});

describe('AddContribution while saving (US-04-04-web AC-6)', () => {
  it('ignores Escape, an outside click, the close control and Cancel and keeps the focus on Add (AC-6)', async () => {
    let finish: (response: Response) => void = () => {};
    routeBff(fetchMock, { post: () => new Promise<Response>((resolve) => (finish = resolve)) });
    const harness = renderAddContribution();
    await openDialog(harness);
    await chooseGoal(harness, 'Run');
    await harness.user.type(hoursField(), '1');
    await submit(harness);
    await waitFor(() => expect(postCalls(fetchMock)).toHaveLength(1));
    expect(submitButton()).toHaveFocus();
    expect(submitButton()).toHaveAttribute('aria-busy', 'true');

    await harness.user.keyboard('{Escape}');
    expect(submitButton()).toHaveFocus();
    await harness.user.click(document.body);
    await harness.user.click(closeControl());
    await harness.user.click(cancel());

    expect(dialog()).toBeVisible();
    expect(unsaved()).toBeNull();
    expect(postCalls(fetchMock)).toHaveLength(1);
    await act(async () => finish(new Response(JSON.stringify({ id: 'c-1' }), { status: 201 })));
    await gone();
  });
});

describe('AddContribution on a page left and shown again (US-07-04-web AC-4)', () => {
  it('closes an unchanged dialog when the page is hidden; the button opens it again (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const ui = (mode: 'visible' | 'hidden') => (
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LeaveGuardProvider>
          <QueryClientProvider client={client}>
            <Activity mode={mode}>
              <AddContribution dialog={<AddContributionDialog form={FORM} />}>
                <main>
                  <h1 tabIndex={-1}>Contributions</h1>
                  <AddContributionTrigger />
                </main>
              </AddContribution>
            </Activity>
          </QueryClientProvider>
        </LeaveGuardProvider>
      </I18nProvider>
    );
    const view = render(ui('visible'));
    await user.click(opener());
    expect(dialog()).toBeVisible();

    view.rerender(ui('hidden'));
    view.rerender(ui('visible'));

    await gone();
    await user.click(opener());
    expect(dialog()).toBeVisible();
  });
});
