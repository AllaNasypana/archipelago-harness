import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, configure, render, screen, waitFor } from '@testing-library/react';
import { Suspense, use } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import {
  ADD,
  dialog,
  FORM,
  goalField,
  hoursField,
  inDialog,
  openDialog,
  opener,
  PROJECT_CAREER,
  projectField,
  renderAddContribution,
  routeBff,
  type Harness,
} from '@/test/contribution-form-harness';
import type { ContributionFormData } from '../../types';
import { AddContribution } from '../add-contribution';
import { AddContributionDialog } from './add-contribution-dialog';

// Reads the real address, so a parameter the code removes is gone on the next render.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset();
  routeBff(fetchMock);
  vi.stubGlobal('fetch', fetchMock);
  visit();
});
afterEach(() => {
  configure({ reactStrictMode: false });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function visit(search = '') {
  window.history.replaceState({}, '', `/en/contributions${search}`);
}
/** What following the link inside the application does to the mounted page. */
function follow(
  harness: Harness,
  search = '?dialog=add',
  form: ContributionFormData | null = FORM,
) {
  visit(search);
  act(() => harness.reread(form));
}
const queryDialog = () => screen.queryByRole('dialog', { name: ADD.en });
const opened = () => waitFor(() => expect(dialog()).toBeVisible());
const title = () => screen.getByRole('heading', { name: 'Contributions' });
async function cancel({ user }: Harness) {
  await user.click(inDialog().getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(queryDialog()).toBeNull());
}

describe('Add Contribution opened by the link (US-07-04-web)', () => {
  it('opens the empty form with the focus on Project, removes the parameter, and opens again on the next use (AC-1)', async () => {
    visit('?dialog=add');
    const harness = renderAddContribution();

    await opened();
    expect(window.location.pathname).toBe('/en/contributions');
    expect(window.location.search).toBe('');
    await waitFor(() => expect(projectField()).toHaveFocus());
    expect(goalField()).toHaveTextContent('Select a goal');
    expect(hoursField()).toHaveValue('');
    await cancel(harness);

    follow(harness);

    await opened();
    expect(window.location.search).toBe('');
  });

  it('leaves the dialog open in Strict Mode, which runs every effect twice (AC-1)', async () => {
    configure({ reactStrictMode: true });
    visit('?dialog=add');

    renderAddContribution();

    await opened();
    expect(window.location.search).toBe('');
  });

  it('gives the focus to the page title after a link opening, also after an earlier use of the button (AC-2)', async () => {
    const harness = renderAddContribution();
    await openDialog(harness);
    await cancel(harness);
    await waitFor(() => expect(opener()).toHaveFocus());

    follow(harness);
    await opened();
    await cancel(harness);

    await waitFor(() => expect(title()).toHaveFocus());
    await openDialog(harness);
    await cancel(harness);
    await waitFor(() => expect(opener()).toHaveFocus());
  });

  it.each([
    ['an unknown value', 'edit', FORM],
    ['no Goal that can receive a Contribution', 'add', { ...FORM, goals: [] }],
    ['a failed read of the form data', 'add', null],
  ])(
    'opens nothing for %s, removes only the parameter and leaves the focus (AC-3)',
    async (_name, value, form) => {
      const harness = renderAddContribution({ form });
      const outside = screen.getByRole('link', { name: 'Outside link' });
      act(() => outside.focus());

      follow(harness, `?projectId=${PROJECT_CAREER}&dialog=${value}&other=1`, form);

      await waitFor(() =>
        expect(window.location.search).toBe(`?projectId=${PROJECT_CAREER}&other=1`),
      );
      expect(queryDialog()).toBeNull();
      expect(outside).toHaveFocus();
      act(() => harness.reread(FORM));
      expect(queryDialog()).toBeNull();
    },
  );
});

type SlotProps = { data: Promise<ContributionFormData> };

function Slot({ data }: SlotProps) {
  return <AddContributionDialog form={use(data)} />;
}

/** The page while the dialog slot still waits for its server read. */
async function renderSuspended() {
  let resolve: (form: ContributionFormData) => void = () => {};
  const data = new Promise<ContributionFormData>((done) => (resolve = done));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = () => (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <AddContribution
            dialog={
              <Suspense fallback={null}>
                <Slot data={data} />
              </Suspense>
            }
          >
            <main>
              <h1 tabIndex={-1}>Contributions</h1>
            </main>
          </AddContribution>
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const view = await act(async () => render(ui()));
  return {
    rerender: () => act(async () => view.rerender(ui())),
    arrive: () => act(async () => resolve(FORM)),
  };
}

describe('the link before the form data came (US-07-04-web)', () => {
  it('keeps the parameter while the slot waits, then opens the dialog and removes it (AC-1)', async () => {
    visit('?dialog=add');
    const page = await renderSuspended();
    expect(queryDialog()).toBeNull();
    expect(window.location.search).toBe('?dialog=add');

    await page.arrive();

    await opened();
    expect(window.location.search).toBe('');
  });

  it('opens nothing and rewrites nothing once a filter change dropped the parameter; a new use opens (AC-2)', async () => {
    visit('?dialog=add');
    const page = await renderSuspended();
    visit('?from=2026-12-01');
    await page.rerender();
    const replace = vi.spyOn(window.history, 'replaceState');

    await page.arrive();

    expect(queryDialog()).toBeNull();
    expect(replace).not.toHaveBeenCalled();
    expect(window.location.search).toBe('?from=2026-12-01');

    visit('?dialog=add');
    await page.rerender();
    await opened();
  });
});
