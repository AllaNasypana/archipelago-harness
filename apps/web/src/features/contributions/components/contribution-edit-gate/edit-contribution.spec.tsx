import { renderHook, screen, waitFor } from '@testing-library/react';
import { opener } from '@/test/contribution-form-harness';
import {
  addDialog,
  editButton,
  editButtons,
  editDialog,
  editRow,
  openEdit,
  renderEdit,
  routeUpdate,
} from '@/test/edit-contribution-harness';
import { useEditContribution } from '../../hooks/use-edit-contribution';
import { EditContributionContext } from '../edit-contribution-context';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(async () => {
  // A dialog left open by the previous test reports its close-autofocus in a timeout after cleanup.
  await new Promise((resolve) => setTimeout(resolve));
  fetchMock.mockReset();
  routeUpdate(fetchMock);
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState({}, '', '/en/contributions');
  vi.spyOn(window.history, 'back').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('EditContribution owner beside Add (US-04-07-web AC-1, AC-2, AC-6, C4)', () => {
  it('opens Edit, not Add, from a row action (AC-1, AC-2)', async () => {
    const harness = renderEdit({ rows: [editRow(1), editRow(2)] });

    await openEdit(harness, 1);

    expect(editDialog()).toBeVisible();
    expect(addDialog()).toBeNull();
  });

  it('opens Add, not Edit, from the header Add and from the empty-block Add that sits inside the Edit owner (AC-1, C4)', async () => {
    const harness = renderEdit({ emptyAdd: true });

    for (const index of [0, 1]) {
      await harness.user.click(opener('en', index));
      expect(addDialog()).not.toBeNull();
      expect(screen.queryByRole('dialog', { name: 'Edit Contribution' })).toBeNull();
      await harness.user.click(screen.getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
  });

  it('offers no Edit action and still opens Add when the api today is unreadable (AC-1)', async () => {
    const harness = renderEdit({ today: null, emptyAdd: true });

    expect(editButtons()).toHaveLength(0);
    await harness.user.click(opener('en', 1));
    expect(addDialog()).not.toBeNull();
  });

  it('starts every opening from the row it was opened on, with the stored values (AC-2)', async () => {
    const harness = renderEdit({
      rows: [editRow(1, { note: 'First' }), editRow(2, { note: 'Second', durationMinutes: 45 })],
    });

    await openEdit(harness, 0);
    expect(screen.getByRole('textbox', { name: /^Note/ })).toHaveValue('First');
    await harness.user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await openEdit(harness, 1);

    expect(screen.getByRole('textbox', { name: /^Note/ })).toHaveValue('Second');
    expect(screen.getByRole('textbox', { name: /^Hours/ })).toHaveValue('0');
    expect(screen.getByRole('textbox', { name: /^Minutes/ })).toHaveValue('45');
  });

  it('keeps the open form, its values and its opening row when a re-read drops or changes the row (AC-2, C4)', async () => {
    const harness = renderEdit({ rows: [editRow(1, { note: 'Kept' })] });
    await openEdit(harness);

    harness.reread([editRow(1, { note: 'Changed elsewhere', version: 9 })]);
    expect(editDialog()).toBeVisible();
    expect(screen.getByRole('textbox', { name: /^Note/ })).toHaveValue('Kept');
    harness.reread([]);

    expect(editDialog()).toBeVisible();
    expect(screen.getByRole('textbox', { name: /^Note/ })).toHaveValue('Kept');
    expect(editButtons()).toHaveLength(0);
  });

  it('returns the focus to the row action on Cancel, and to the page title once the row is gone (AC-6)', async () => {
    const harness = renderEdit({ rows: [editRow(1), editRow(2)] });
    await openEdit(harness, 1);
    await harness.user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(editButton(1)).toHaveFocus());

    await openEdit(harness, 1);
    harness.reread([editRow(1)]);
    await harness.user.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Contributions' })).toHaveFocus(),
    );
  });
});

describe('useEditContribution (US-04-07-web AC-1, pattern 05)', () => {
  it('returns the value of the Provider above it and throws without one', () => {
    const value = { open: vi.fn() };
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useEditContribution(), {
      wrapper: ({ children }) => (
        <EditContributionContext value={value}>{children}</EditContributionContext>
      ),
    });

    expect(result.current).toBe(value);
    expect(() => renderHook(() => useEditContribution())).toThrow();
  });
});
