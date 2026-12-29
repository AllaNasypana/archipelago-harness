import { act, screen } from '@testing-library/react';
import { getMessages } from '@/features/i18n';
import { setSigningOut } from '@/lib/utils/running-saves';
import { answers, failure, networkError } from '@/test/answers-bff';
import { goOffline } from '@/test/offline';
import {
  bff,
  field,
  focusWindow,
  heading,
  open,
  querySection,
  queryRetry,
  retryButton,
  saveStatus,
  serve,
  setUpReflectionPage,
  tick,
  typeAndSave,
  user,
  WEEK,
  type PageProps,
} from '@/test/your-reflection-harness';

const replace = vi.fn<(url: string) => void>();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

setUpReflectionPage(replace, refresh);

const NEXT = 'What will I change next week?';
const bodies = () => bff.puts().map((call) => call.body);

async function failedSave(props: PageProps = {}) {
  bff.reply('PUT', failure(500, 'unexpected'));
  const page = await open(props);
  await typeAndSave('kept');
  expect(saveStatus()).toBe('Save Failed');
  return page;
}

describe('Your Reflection timer and blur (AC-2)', () => {
  it('saves 1 s after the last key, and reads Saved only after the answer (AC-2)', async () => {
    await open();
    expect(saveStatus()).toBeNull();
    const release = bff.hold('PUT');

    await user.type(field(), 'a');
    expect(saveStatus()).toBe('Saving…');
    await tick(999);
    expect(bff.puts()).toHaveLength(0);
    await tick(1);

    expect(bff.puts()).toHaveLength(1);
    const [put] = bff.puts();
    expect(put!.url).toBe(`/api/reflections/weeks/${WEEK}/answers`);
    expect(put!.body).toEqual(answers('a', 3));
    expect(put!.init.keepalive).toBe(true);
    expect(saveStatus()).toBe('Saving…');
    release();
    await tick();
    expect(saveStatus()).toBe('Saved');
  });

  it('saves at once when the field loses the focus, and not again (AC-2)', async () => {
    await open();
    await user.type(field(), 'a');

    await user.tab();
    await tick();

    expect(bodies()).toEqual([answers('a', 3)]);
    await tick(2000);
    expect(bff.puts()).toHaveLength(1);
  });

  it.each([
    ['an emptied answer', 'stored', '', ''],
    ['an answer of spaces only', '', '   ', '   '],
  ])('sends %s exactly as typed (AC-2, R9)', async (_name, stored, typed, sent) => {
    serve(answers(stored));
    await open();

    await user.clear(field());
    if (typed) await user.type(field(), typed);
    await tick(1000);

    expect(bodies()).toEqual([answers(sent, 3)]);
    expect(saveStatus()).toBe('Saved');
  });

  it('sends text typed during a save after it, with the new version (AC-2)', async () => {
    await open();
    const first = bff.hold('PUT');
    const second = bff.hold('PUT');
    await typeAndSave('one');
    await typeAndSave(' two');
    expect(bff.puts()).toHaveLength(1);

    first();
    await tick();

    expect(bodies()).toEqual([answers('one', 3), answers('one two', 4)]);
    expect(saveStatus()).toBe('Saving…');
    second();
    await tick();
    expect(saveStatus()).toBe('Saved');
  });
});

describe('Your Reflection failed save (AC-3)', () => {
  it.each([
    ['a 500', failure(500, 'unexpected')],
    ['a network error', networkError],
  ])('after %s keeps the text and sends nothing without an action (AC-3)', async (_name, reply) => {
    bff.reply('PUT', reply);
    await open();

    await typeAndSave('kept');

    expect(saveStatus()).toBe('Save Failed');
    expect(retryButton()).toBeInTheDocument();
    expect(field().value).toBe('kept');
    expect(document.querySelector('[data-sonner-toast]')).toBeNull();
    await tick(10_000);
    await user.tab();
    await tick();
    expect(bff.puts()).toHaveLength(1);
  });

  it('sends all three answers again on Retry (AC-3)', async () => {
    serve(answers('', 3, { willChangeNextWeek: 'sleep' }));
    await failedSave();

    await user.click(retryButton());
    await tick();

    expect(bodies()[1]).toEqual(answers('kept', 3, { willChangeNextWeek: 'sleep' }));
    expect(saveStatus()).toBe('Saved');
    expect(queryRetry()).toBeNull();
  });

  it('sends all three answers again on a new change (AC-3)', async () => {
    await failedSave();

    await user.type(field(NEXT), 'more');
    await tick(1000);

    expect(bodies()[1]).toEqual(answers('kept', 3, { willChangeNextWeek: 'more' }));
    expect(saveStatus()).toBe('Saved');
  });

  /** The server takes the save and the answer is lost. */
  const lost = (apply: () => Response): Response => {
    apply();
    return networkError();
  };

  it('saves text refused after a lost answer with the version read (AC-3, C4)', async () => {
    bff.reply('PUT', lost);
    await open();
    await typeAndSave('A');

    await typeAndSave('B');
    await tick();

    expect(bodies()).toEqual([answers('A', 3), answers('AB', 3), answers('AB', 4)]);
    expect(bff.gets()).toHaveLength(2);
    expect(saveStatus()).toBe('Saved');
  });

  it('counts a save the server already holds as saved on Retry (AC-3)', async () => {
    bff.reply('PUT', lost);
    await open();
    await typeAndSave('A');

    await user.click(retryButton());
    await tick();

    expect(bff.puts()).toHaveLength(2);
    expect(bff.gets()).toHaveLength(2);
    expect(saveStatus()).toBe('Saved');
  });

  it('never overwrites answers changed elsewhere (US-08-07-web AC-1)', async () => {
    await open();
    bff.store(answers('theirs', 5));

    await typeAndSave('mine');

    expect(saveStatus()).toBeNull();
    expect(queryRetry()).toBeNull();
    expect(field().value).toBe('mine');
    expect(bodies().map((body) => body.version)).toEqual([3]);
    expect(bff.stored()).toEqual(answers('theirs', 5));
  });
});

describe('Your Reflection focus of Retry (AC-3, C7)', () => {
  async function pressRetry() {
    await failedSave();
    const release = bff.hold('PUT');
    const retry = retryButton();
    await user.click(retry);
    await tick();
    expect(retry).toHaveAttribute('aria-busy', 'true');
    expect(retry).toHaveFocus();
    expect(saveStatus()).toBe('Saving…');
    await user.click(retry);
    await tick();
    expect(bff.puts()).toHaveLength(2);
    return { retry, release };
  }

  it('goes to the section heading when Retry goes after a success (AC-3)', async () => {
    const { release } = await pressRetry();

    release();
    await tick();

    expect(queryRetry()).toBeNull();
    expect(heading()).toHaveFocus();
  });

  it('stays on Retry, no longer busy, after a failure (AC-3)', async () => {
    const { retry, release } = await pressRetry();

    release(failure(500, 'unexpected'));
    await tick();

    expect(retry).not.toHaveAttribute('aria-busy');
    expect(retry).toHaveFocus();
  });

  it('leaves a focus that is elsewhere (AC-3)', async () => {
    const { release } = await pressRetry();
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    act(() => elsewhere.focus());

    release();
    await tick();

    expect(queryRetry()).toBeNull();
    expect(elsewhere).toHaveFocus();
  });
});

describe('Your Reflection hold of a page re-read (AC-5)', () => {
  it('holds the refresh while text is unsaved and runs it once when saved (AC-5)', async () => {
    await open();
    const release = bff.hold('PUT');
    await user.type(field(), 'a');
    await focusWindow();
    expect(refresh).not.toHaveBeenCalled();
    await tick(1000);
    expect(refresh).not.toHaveBeenCalled();
    release(failure(500, 'unexpected'));
    await tick();
    expect(saveStatus()).toBe('Save Failed');
    expect(refresh).not.toHaveBeenCalled();

    await user.click(retryButton());
    await tick();

    expect(saveStatus()).toBe('Saved');
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe('Your Reflection leaving (AC-6)', () => {
  type Page = Awaited<ReturnType<typeof open>>;
  const hideDocument = () => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
  };
  const pageHide = () => act(() => void window.dispatchEvent(new Event('pagehide')));
  const LEAVES: [string, (page: Page) => void][] = [
    ['the page is hidden', (page) => page.update({ isHidden: true })],
    ['the page is unmounted', (page) => page.update({ isMounted: false })],
    ['the document gets pagehide', pageHide],
    ['the document becomes hidden', hideDocument],
  ];

  it.each(LEAVES)('sends waiting text once when %s (AC-6)', async (_name, leave) => {
    const page = await open();
    await user.type(field(), 'a');

    leave(page);
    await tick();

    expect(bodies()).toEqual([answers('a', 3)]);
    expect(bff.puts()[0]!.init.keepalive).toBe(true);
    await tick(2000);
    expect(bff.puts()).toHaveLength(1);
  });

  it.each(LEAVES.filter(([name]) => !name.includes('pagehide')))(
    'sends text typed during a save after it when %s (AC-6)',
    async (_name, leave) => {
      const page = await open();
      const release = bff.hold('PUT');
      await typeAndSave('one');
      await user.type(field(), ' two');

      leave(page);
      pageHide();
      await tick();
      expect(bff.puts()).toHaveLength(1);
      release();
      await tick();

      expect(bodies()).toEqual([answers('one', 3), answers('one two', 4)]);
      expect(bff.puts()[1]!.init.keepalive).toBe(true);
    },
  );

  it('sends no second request on pagehide while a save runs (AC-6)', async () => {
    await open();
    bff.hold('PUT');
    await typeAndSave('one');
    await user.type(field(), ' two');

    pageHide();
    await tick();

    expect(bff.puts()).toHaveLength(1);
  });

  it.each(LEAVES)(
    'does not send the text of a failed save when %s (AC-6)',
    async (_name, leave) => {
      const page = await failedSave();

      leave(page);
      await tick(2000);

      expect(bff.puts()).toHaveLength(1);
    },
  );

  it('shows nothing of a save that fails after the page was left (AC-6)', async () => {
    const page = await open();
    const release = bff.hold('PUT');
    await user.type(field(), 'a');
    page.update({ isHidden: true });
    await tick();
    expect(bff.puts()).toHaveLength(1);

    release(failure(500, 'unexpected'));
    await tick();
    page.update({});
    await tick();

    expect(saveStatus()).toBeNull();
    expect(queryRetry()).toBeNull();
    expect(document.querySelector('[data-sonner-toast]')).toBeNull();
  });
});

describe('Your Reflection locked (AC-7)', () => {
  const finalized = failure(409, 'week_finalized');
  const LOCKED = {
    en: 'The week was finalized in another tab or on another device. You can still copy your text from here.',
    uk: 'Тиждень фіналізовано в іншій вкладці або на іншому пристрої. Текст звідси ще можна скопіювати.',
  };
  const lockedTitle = getMessages('en').reflections.week.answers.finalizedTitle;

  it.each(['en', 'uk'] as const)(
    'makes the fields read-only under a banner in %s, without Retry (AC-7)',
    async (locale) => {
      const messages = getMessages(locale);
      const text = messages.reflections.week.answers;
      bff.reply('PUT', finalized);
      const page = await open({ locale });
      const textbox = screen.getByRole('textbox', { name: text.wentWell });

      await user.type(textbox, 'kept');
      await tick(1000);

      for (const each of screen.getAllByRole('textbox')) {
        expect(each).toHaveAttribute('readonly');
        expect(each).toBeEnabled();
      }
      expect(textbox).toHaveValue('kept');
      expect(screen.getByText(text.finalizedTitle)).toBeInTheDocument();
      expect(screen.getByText(LOCKED[locale])).toBeInTheDocument();
      expect(screen.queryByText(messages.focus.page.finalizedBanner.title)).toBeNull();
      expect(screen.queryByText(text.description)).toBeNull();
      for (const state of [text.saving, text.saved, text.saveFailed]) {
        expect(screen.queryByText(state, { exact: true })).toBeNull();
      }
      expect(screen.queryByRole('button', { name: new RegExp(`^${text.retry}`) })).toBeNull();
      expect(refresh).toHaveBeenCalledTimes(1);
      page.update({ locale, status: 'finalized' });
      await tick(2000);
      expect(screen.getByRole('textbox', { name: text.wentWell })).toHaveValue('kept');
      expect(bff.puts()).toHaveLength(1);
    },
  );

  it('reads no review again while offline (AC-7)', async () => {
    bff.reply('PUT', finalized);
    await open();
    await user.type(field(), 'kept');
    goOffline();

    await tick(1000);

    expect(field()).toHaveAttribute('readonly');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('moves the focus of a pressed Retry to the section heading (AC-7)', async () => {
    await failedSave();
    bff.reply('PUT', finalized);

    await user.click(retryButton());
    await tick();

    expect(queryRetry()).toBeNull();
    expect(heading()).toHaveFocus();
  });

  it('keeps unsaved text when the review says finalized, until it is saved (AC-7)', async () => {
    const page = await failedSave();

    page.update({ status: 'finalized' });
    await tick();

    expect(field().value).toBe('kept');
    await user.click(retryButton());
    await tick();

    expect(querySection()).not.toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('kept')).toBeInTheDocument();
  });

  it('locks a failed save that the finalized week refuses on Retry (AC-7)', async () => {
    const page = await failedSave();
    page.update({ status: 'finalized' });
    await tick();
    bff.reply('PUT', finalized);

    await user.click(retryButton());
    await tick();

    expect(screen.getByText(lockedTitle)).toBeInTheDocument();
    expect(field().value).toBe('kept');
    expect(field()).toHaveAttribute('readonly');
    expect(queryRetry()).toBeNull();
  });

  it('shows the stored answers as text once the page was left and opened again (AC-7)', async () => {
    serve(answers('stored'));
    bff.reply('PUT', finalized);
    const page = await open();
    await typeAndSave(' lost');
    expect(screen.getByText(lockedTitle)).toBeInTheDocument();

    page.update({ status: 'finalized', isHidden: true });
    await tick();
    page.update({ status: 'finalized' });
    await tick();

    expect(screen.getByText('stored')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText(lockedTitle)).toBeNull();
  });
});

describe('Your Reflection session of a save', () => {
  const LEAVE_PATHS = [
    ['session_expired', '/en/session-expired?reason=expired'],
    ['session_missing', '/en/login'],
  ] as const;

  it.each(LEAVE_PATHS)('leaves on %s of the save (Session)', async (code, path) => {
    bff.reply('PUT', failure(401, code));
    await open();

    await typeAndSave('a');

    expect(replace).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(path));
  });

  it('leaves through the clear route on session_expired of the read after stale_write (Session)', async () => {
    await open();
    bff.store(answers('theirs', 5));
    bff.reply('GET', failure(401, 'session_expired'));

    await typeAndSave('mine');

    expect(replace).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('/api/session/clear?'));
    expect(saveStatus()).not.toBe('Save Failed');
  });

  it('leaves on session_expired of a save whose page was left (Session)', async () => {
    const page = await open();
    bff.reply('PUT', failure(401, 'session_expired'));
    await user.type(field(), 'a');

    page.update({ isHidden: true });
    await tick();

    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('does not navigate while signing out, and reads Save Failed (Session)', async () => {
    bff.reply('PUT', failure(401, 'session_expired'));
    await open();
    await user.type(field(), 'a');
    setSigningOut(true);
    try {
      await tick(1000);

      expect(bff.puts()).toHaveLength(1);
      expect(replace).not.toHaveBeenCalled();
      expect(saveStatus()).toBe('Save Failed');
    } finally {
      setSigningOut(false);
    }
  });
});
