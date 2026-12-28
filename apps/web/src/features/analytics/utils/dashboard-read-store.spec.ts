import type { DashboardPeriod, DashboardRead } from '../types';

let saves: typeof import('@/lib/utils/dashboard-save-store');
let store: typeof import('./dashboard-read-store');

/** Each case has its own tab: both stores are module state. */
beforeEach(async () => {
  vi.resetModules();
  saves = await import('@/lib/utils/dashboard-save-store');
  store = await import('./dashboard-read-store');
});

const WEEK = '2026-11-23';
let answers = 0;
const read = (snapshot: string, weekStart = WEEK): DashboardRead => ({
  id: `read-${(answers += 1)}`,
  week: { weekStart, snapshot },
});
const failed = (): DashboardRead => ({ id: `read-${(answers += 1)}`, week: null });

const open = (entry: string, period: DashboardPeriod = 'current') =>
  store.showDashboard(entry, period);
/** A release is a hide once the task has ended. */
const leave = async (release: () => void) => {
  release();
  await Promise.resolve();
};
const save = () => saves.reportDashboardSave();
const show = (answer: DashboardRead) => {
  store.showDashboardRead(answer);
  return answer;
};
const line = () => store.getUpdatedLine();
const onScreen = () => store.hasDashboardValuesOnScreen();
const claim = (answer: DashboardRead) => store.claimDashboardReread(answer.id);

/** Week shown with `a`, the page left, a save, the return by a link to a new entry. */
async function returnAfterSave(shown = read('a')) {
  const release = open('e1');
  show(shown);
  await leave(release);
  save();
  return open('e2');
}

describe('dashboard-read-store: the line and the saves (US-07-08-web AC-2, AC-3, AC-4)', () => {
  it('counts each save once (AC-2)', () => {
    const before = saves.getDashboardSaves();

    save();

    expect(saves.getDashboardSaves()).toBe(before + 1);
    expect(saves.getServerDashboardSaves()).toBe(0);
  });

  it('gives the line for a differing week on the return after a save (AC-2)', async () => {
    await returnAfterSave();

    show(read('b'));

    expect(line()).not.toBeNull();
  });

  it('gives one line for two saves, and none again once used up (AC-4)', async () => {
    const release = open('e1');
    show(read('a'));
    await leave(release);
    save();
    save();
    open('e2');
    show(read('b'));
    const shown = line();
    expect(shown).not.toBeNull();
    store.endUpdatedLine(shown!);

    show(read('c'));

    expect(line()).toBeNull();
  });

  it('gives none for equal values and uses the save up (AC-3, AC-4)', async () => {
    await returnAfterSave();

    show(read('a'));
    expect(line()).toBeNull();
    show(read('b'));
    expect(line()).toBeNull();
  });

  it('gives none for a week not shown before and uses the save up (AC-3, AC-4)', async () => {
    await returnAfterSave();

    show(read('b', '2026-11-30'));
    expect(line()).toBeNull();
    show(read('b'));
    expect(line()).toBeNull();
  });

  it('gives none on the first open after a save (AC-3)', () => {
    save();
    open('e1');

    show(read('a'));

    expect(line()).toBeNull();
    expect(onScreen()).toBe(true);
  });

  it('gives none without a save and remembers the new values (AC-3)', async () => {
    const release = open('e1');
    show(read('a'));
    show(read('b'));
    expect(line()).toBeNull();
    await leave(release);
    save();
    open('e2');

    show(read('b'));

    expect(line()).toBeNull();
  });

  it('uses nothing up for a failed read: a differing one then gives the line (AC-5)', async () => {
    await returnAfterSave();

    show(failed());
    expect(line()).toBeNull();
    show(read('b'));

    expect(line()).not.toBeNull();
  });

  it('gives no second line when the same read is shown again (AC-4)', async () => {
    await returnAfterSave();
    const answer = show(read('b'));
    store.endUpdatedLine(line()!);

    show(answer);

    expect(line()).toBeNull();
    expect(onScreen()).toBe(true);
  });

  it('ends only the line it is asked to end and tells its subscribers (AC-2)', async () => {
    await returnAfterSave();
    const changed = vi.fn();
    const unsubscribe = store.subscribeDashboardReads(changed);
    show(read('b'));
    const shown = line()!;
    expect(changed).toHaveBeenCalled();

    store.endUpdatedLine(shown + 1);
    expect(line()).toBe(shown);
    store.endUpdatedLine(shown);

    expect(line()).toBeNull();
    unsubscribe();
  });

  it('ends the line and the values on screen for good when the page is hidden (AC-4)', async () => {
    const release = await returnAfterSave();
    show(read('b'));

    await leave(release);
    expect(line()).toBeNull();
    expect(onScreen()).toBe(false);
    open('e2');

    expect(line()).toBeNull();
  });

  it('keeps an unused save over a hide (AC-4)', async () => {
    const release = await returnAfterSave();
    await leave(release);
    open('e3');

    show(read('b'));

    expect(line()).not.toBeNull();
  });

  it('ends the line and the values on screen on a change of period (AC-4)', async () => {
    const release = await returnAfterSave();
    show(read('b'));

    release();
    open('e2', 'previous');
    await Promise.resolve();

    expect(line()).toBeNull();
    expect(onScreen()).toBe(false);
  });

  it('uses the saves up on a change of period before any answer (AC-4)', async () => {
    const release = open('e1');
    show(read('a'));
    save();
    release();
    const previous = open('e1', 'previous');
    previous();
    open('e1', 'current');
    await Promise.resolve();

    show(read('a'));
    show(read('b'));

    expect(line()).toBeNull();
  });

  it('treats a release followed at once by the same entry as no hide (Strict Mode)', async () => {
    const release = await returnAfterSave();
    show(read('b'));
    const shown = line();

    release();
    open('e2');
    await Promise.resolve();

    expect(shown).not.toBeNull();
    expect(line()).toBe(shown);
    expect(onScreen()).toBe(true);
  });

  it('treats a release followed at once by another entry as a hide (AC-4)', async () => {
    const release = await returnAfterSave();
    show(read('b'));

    release();
    open('e3');
    await Promise.resolve();

    expect(line()).toBeNull();
    expect(onScreen()).toBe(false);
  });
});

describe('dashboard-read-store: values on screen (US-07-08-web AC-5, AC-6)', () => {
  it('has them after a successful read, also after a failed one that follows', () => {
    open('e1');
    expect(onScreen()).toBe(false);
    show(read('a'));
    expect(onScreen()).toBe(true);

    show(failed());

    expect(onScreen()).toBe(true);
  });

  it('has none after a failed read alone (AC-6)', () => {
    open('e1');

    show(failed());

    expect(onScreen()).toBe(false);
  });

  it('has none once the shown read is outdated, a line already shown running on (AC-5)', async () => {
    await returnAfterSave();
    show(read('b'));
    const shown = line();

    save();

    expect(shown).not.toBeNull();
    expect(line()).toBe(shown);
    expect(onScreen()).toBe(false);
  });
});

describe('dashboard-read-store: the outdated read (US-07-08-web AC-1, AC-4)', () => {
  it('is the restored read of an entry left before the save, not the one asked after it', async () => {
    const release = open('e1');
    const answer = show(read('a'));
    expect(claim(answer)).toBe(false);
    await leave(release);
    save();
    open('e1');
    show(answer);

    expect(claim(answer)).toBe(true);
    const next = show(read('b'));
    expect(claim(next)).toBe(false);
    expect(line()).not.toBeNull();
  });

  it('is claimed once per showing until the page is hidden (AC-1)', async () => {
    const release = open('e1');
    const answer = show(read('a'));
    save();

    expect(claim(answer)).toBe(true);
    expect(claim(answer)).toBe(false);
    await leave(release);
    open('e1');
    show(answer);

    expect(claim(answer)).toBe(true);
  });

  it('still is one after the save was used up by another entry (AC-1)', async () => {
    const release = open('e1');
    const old = show(read('a'));
    await leave(release);
    save();
    const second = open('e2');
    show(read('b'));
    await leave(second);
    open('e1');
    show(old);

    expect(claim(old)).toBe(true);
    expect(claim(show(read('b')))).toBe(false);
  });

  it.each([
    ['', async () => save()],
    [
      ', with a leave and Back in between',
      async (release: () => void) => {
        await leave(release);
        save();
        open('e1');
      },
    ],
  ])(
    'is one when a save settles between the opening and the first showing%s (AC-4)',
    async (_name, between) => {
      const release = open('e0');
      show(read('a'));
      await leave(release);
      const entry = open('e1');
      await between(entry);

      const answer = show(read('b'));

      expect(claim(answer)).toBe(true);
      expect(line()).toBeNull();
      expect(onScreen()).toBe(false);
      show(read('b'));
      expect(line()).not.toBeNull();
    },
  );

  it('is one when a save settles during the re-read of an outdated read (AC-4)', async () => {
    const release = open('e1');
    const old = show(read('a'));
    await leave(release);
    save();
    open('e1');
    show(old);
    save();

    const during = show(read('b'));

    expect(claim(during)).toBe(true);
    expect(line()).toBeNull();
    expect(claim(show(read('c')))).toBe(false);
    expect(line()).not.toBeNull();
  });

  it('is one when a save settles during Try again (AC-4)', async () => {
    await returnAfterSave();
    show(failed());
    save();

    const retried = show(read('b'));

    expect(claim(retried)).toBe(true);
    expect(line()).toBeNull();
    show(read('b'));
    expect(line()).not.toBeNull();
  });

  it('is one for a re-read left unfinished before a save and shown after Back (AC-4)', async () => {
    const release = open('e1');
    show(read('a'));
    save();
    await leave(release);
    open('e1');

    const late = show(read('a2'));

    expect(claim(late)).toBe(true);
    expect(line()).toBeNull();
    show(read('b'));
    expect(line()).not.toBeNull();
  });

  it('is none after a save before a new entry is opened (AC-1)', async () => {
    await returnAfterSave();

    expect(claim(show(read('b')))).toBe(false);
  });

  it('is none for a read asked after the last showing that followed the save (AC-1)', () => {
    open('e1');
    show(read('a'));
    save();
    expect(claim(show(read('a')))).toBe(true);

    expect(claim(show(read('b')))).toBe(false);
  });
});

describe('dashboard-read-store: a new entry and the navigation (US-08-13-web AC-2)', () => {
  const note = (type: 'push' | 'replace' | 'traverse') => saves.noteNavigationStart(type);

  /** Week shown with `a` at an entry, then left. */
  async function shownAndLeft() {
    const release = open('e1');
    show(read('a'));
    await leave(release);
  }

  /** An outdated read gives no line and is read again; the next differing read gives it. */
  function expectLateThenLine() {
    const late = show(read('a'));
    expect(claim(late)).toBe(true);
    expect(line()).toBeNull();
    expect(onScreen()).toBe(false);
    show(read('b'));
    expect(line()).not.toBeNull();
  }

  it('dates a new entry before a save that settled after the press (AC-2)', async () => {
    await shownAndLeft();
    note('push');
    save();
    open('e2');

    expectLateThenLine();
  });

  it('is not outdated after a save that settled before the press (AC-2)', async () => {
    await shownAndLeft();
    note('push');
    save();
    note('push');
    open('e2');

    const fresh = show(read('b'));

    expect(claim(fresh)).toBe(false);
    expect(line()).not.toBeNull();
  });

  it('keeps the date of a known entry over a later push (AC-2)', async () => {
    await shownAndLeft();
    save();
    note('push');
    open('e1');

    expect(claim(show(read('b')))).toBe(true);
  });

  it('keeps the date of a known entry over a later traverse (AC-2)', async () => {
    save();
    note('push');
    await shownAndLeft();
    note('traverse');
    open('e1');

    expect(claim(show(read('b')))).toBe(false);
  });

  it('is outdated by Back to a Dashboard pressed and never shown (AC-2)', async () => {
    await shownAndLeft();
    note('push');
    save();
    note('push');
    note('traverse');
    open('e2');

    expectLateThenLine();
  });

  it('is not outdated by Back without a save in the document (AC-2)', () => {
    note('traverse');
    open('e1');

    const answer = show(read('a'));

    expect(claim(answer)).toBe(false);
    expect(onScreen()).toBe(true);
  });

  it('gives no line on the first switch to the other period after a late save (AC-2)', async () => {
    const lastWeek = '2026-11-16';
    const releasePast = open('e0', 'previous');
    show(read('p', lastWeek));
    await leave(releasePast);
    const release = open('e1');
    show(read('a'));
    note('push');
    save();
    release();
    open('e1', 'previous');
    await Promise.resolve();

    const late = show(read('p', lastWeek));
    expect(claim(late)).toBe(true);
    expect(line()).toBeNull();
    show(read('q', lastWeek));

    expect(line()).toBeNull();
  });
});
