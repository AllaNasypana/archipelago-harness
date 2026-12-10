import { act, screen, waitFor, within } from '@testing-library/react';
import {
  editDate,
  editDialog,
  editHours,
  editMinutes,
  editNote,
  editRow,
  fixedGoal,
  inEdit,
  openEdit,
  patchCalls,
  renderEdit,
  routeUpdate,
  saveButton,
  totalCalls,
} from '@/test/edit-contribution-harness';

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

const isDisabled = (el: HTMLElement) =>
  el.matches(':disabled') || el.closest('[aria-disabled="true"]') !== null;
const day = (name: RegExp) => screen.findByRole('button', { name });

describe('Edit dialog content (US-04-07-web AC-2)', () => {
  it.each([
    ['en', 'Edit Contribution', 'Save Changes', "A contribution's goal can't be changed."],
    ['uk', 'Редагувати внесок', 'Зберегти зміни', 'Ціль внеску змінити не можна.'],
  ] as const)(
    'is a modal dialog titled %s with the %s submit and the goal hint, and no Goal control (AC-2, CON-AC-24)',
    async (locale, title, submit, hint) => {
      const harness = renderEdit({ locale });

      await openEdit(harness, 0, locale);

      expect(editDialog(locale)).toHaveAttribute('aria-modal', 'true');
      expect(within(editDialog(locale)).getByRole('heading', { name: title })).toBeVisible();
      expect(saveButton(locale)).toHaveTextContent(submit);
      expect(inEdit(locale).getByText(hint)).toBeVisible();
      expect(inEdit(locale).queryByRole('combobox')).toBeNull();
    },
  );

  it('shows the Goal and its Project as text in a labelled box that is not a Tab stop (AC-2)', async () => {
    const harness = renderEdit({
      rows: [editRow(1, { goal: { id: editRow().goal.id, name: 'Run 5k', archived: false } })],
    });

    await openEdit(harness);

    expect(fixedGoal()).toHaveTextContent('Run 5k');
    expect(fixedGoal()).toHaveTextContent('Health Plan');
    expect(fixedGoal()).toHaveAttribute('tabindex', '-1');
    expect(inEdit().queryByText(/completed/i)).toBeNull();
  });

  it('starts the focus on the Date field (AC-2, R6)', async () => {
    const harness = renderEdit();

    await openEdit(harness);

    await waitFor(() => expect(editDate()).toHaveFocus());
  });

  it('prefills Date, Hours, Minutes and Note from the stored values (AC-2, CON-AC-23)', async () => {
    const harness = renderEdit({ rows: [editRow(1, { date: '2026-12-03', note: 'Morning run' })] });

    await openEdit(harness);

    expect(editDate()).toHaveTextContent('Dec 3, 2026');
    expect(editHours()).toHaveValue('2');
    expect(editMinutes()).toHaveValue('30');
    expect(editNote()).toHaveValue('Morning run');
  });

  it.each([
    [120, '2', '00'],
    [5, '0', '05'],
    [1440, '24', '00'],
  ])(
    'splits %d stored minutes into Hours %j and Minutes %j (AC-2)',
    async (minutes, hours, rest) => {
      const harness = renderEdit({ rows: [editRow(1, { durationMinutes: minutes })] });

      await openEdit(harness);

      expect(editHours()).toHaveValue(hours);
      expect(editMinutes()).toHaveValue(rest);
    },
  );

  it('shows an empty Note for a null Note (AC-2)', async () => {
    const harness = renderEdit({ rows: [editRow(1, { note: null })] });

    await openEdit(harness);

    expect(editNote()).toHaveValue('');
  });

  it('shows the Date in Ukrainian in the uk page (AC-2, ADR-020)', async () => {
    const harness = renderEdit({ locale: 'uk' });

    await openEdit(harness, 0, 'uk');

    expect(editDate('uk')).toHaveTextContent('3 груд. 2026 р.');
  });
});

describe('Edit dialog Date and day total (US-04-07-web AC-2)', () => {
  it('limits the Date picker to the api today: today is chosen, tomorrow is dimmed (AC-2, D-04-16)', async () => {
    const harness = renderEdit();
    await openEdit(harness);

    await harness.user.click(editDate());

    expect(isDisabled(await day(/December 10, 2026/))).toBe(false);
    expect(isDisabled(await day(/December 11, 2026/))).toBe(true);
  });

  it('sets no lower limit: a stored old Date opens on its month with its days enabled (AC-2, D-04-21)', async () => {
    const harness = renderEdit({ rows: [editRow(1, { date: '2025-06-15' })] });
    await openEdit(harness);

    await harness.user.click(editDate());

    expect(isDisabled(await day(/June 1, 2025/))).toBe(false);
    expect(isDisabled(await day(/June 30, 2025/))).toBe(false);
  });

  it('shows no day-total status and reads no day total, even after Hours change (AC-2, D-04-13)', async () => {
    const harness = renderEdit({ rows: [editRow(1, { durationMinutes: 1440 })] });
    await openEdit(harness);

    await harness.user.clear(editHours());
    await harness.user.type(editHours(), '24');
    await harness.user.type(editMinutes(), '5');

    expect(inEdit().queryByText(/adds up to/)).toBeNull();
    expect(totalCalls(fetchMock)).toHaveLength(0);
    expect(patchCalls(fetchMock)).toHaveLength(0);
  });
});

describe('Edit dialog focus and modality (US-04-07-web AC-2, AC-6, pattern 12)', () => {
  it('wraps Tab and Shift+Tab inside the dialog (AC-2)', async () => {
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(editDate()).toHaveFocus());

    await harness.user.tab({ shift: true });
    expect(inEdit().getByRole('button', { name: 'Close' })).toHaveFocus();
    await harness.user.tab({ shift: true });
    expect(saveButton()).toHaveFocus();
    await harness.user.tab();
    expect(inEdit().getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('hides the page from assistive technology while the dialog is not hidden (AC-2)', async () => {
    const harness = renderEdit();
    await openEdit(harness);

    await waitFor(() =>
      expect(
        screen
          .getByRole('link', { name: 'Outside link', hidden: true })
          .closest('[aria-hidden="true"]'),
      ).not.toBeNull(),
    );
    expect(editDialog().closest('[aria-hidden="true"]')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Outside link' })).toBeNull();
  });

  it('pulls the focus back inside when an outside control is focused (AC-2)', async () => {
    const harness = renderEdit();
    await openEdit(harness);
    await waitFor(() => expect(editDate()).toHaveFocus());
    const outside = screen.getByRole('link', { name: 'Outside link', hidden: true });

    act(() => outside.focus());

    await waitFor(() =>
      expect(editDialog()).toContainElement(document.activeElement as HTMLElement),
    );
  });
});
