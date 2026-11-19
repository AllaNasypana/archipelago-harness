import { browserTimeZone } from './browser-time-zone';

function stubDateTimeFormat(implementation: () => unknown) {
  // A `function`, not an arrow: the implementation may call it with `new`.
  vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function () {
    return implementation();
  } as unknown as typeof Intl.DateTimeFormat);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('browserTimeZone', () => {
  it('returns the resolved time zone of Intl.DateTimeFormat (AC-4)', () => {
    stubDateTimeFormat(() => ({ resolvedOptions: () => ({ timeZone: 'Europe/Kyiv' }) }));

    expect(browserTimeZone()).toBe('Europe/Kyiv');
  });

  it('returns undefined when Intl.DateTimeFormat throws (AC-4)', () => {
    stubDateTimeFormat(() => {
      throw new RangeError('no Intl');
    });

    expect(browserTimeZone()).toBeUndefined();
  });

  it.each([
    ['a number', 5],
    ['undefined', undefined],
    ['null', null],
  ])('returns undefined when the time zone is %s (AC-4)', (_name, timeZone) => {
    stubDateTimeFormat(() => ({ resolvedOptions: () => ({ timeZone }) }));

    expect(browserTimeZone()).toBeUndefined();
  });
});
