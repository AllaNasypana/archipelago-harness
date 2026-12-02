import { clearLocaleFocus, markLocaleFocus, takeLocaleFocus } from './pending-locale-focus';

beforeEach(() => {
  clearLocaleFocus();
});

describe('pending locale focus', () => {
  it('is taken once for the marked kind and locale, then gone (AC-1..AC-4)', () => {
    markLocaleFocus({ kind: 'menu', locale: 'uk' });

    expect(takeLocaleFocus({ kind: 'menu', locale: 'uk' })).toBe(true);
    expect(takeLocaleFocus({ kind: 'menu', locale: 'uk' })).toBe(false);
  });

  it('is false when nothing is marked', () => {
    expect(takeLocaleFocus({ kind: 'toggle', locale: 'en' })).toBe(false);
  });

  it('keeps the mark for another kind of control (AC-1, AC-3)', () => {
    markLocaleFocus({ kind: 'toggle', locale: 'uk' });

    expect(takeLocaleFocus({ kind: 'menu', locale: 'uk' })).toBe(false);
    expect(takeLocaleFocus({ kind: 'toggle', locale: 'uk' })).toBe(true);
  });

  it('keeps the mark for another locale, such as a hidden old tree (AC-1..AC-4)', () => {
    markLocaleFocus({ kind: 'toggle', locale: 'uk' });

    expect(takeLocaleFocus({ kind: 'toggle', locale: 'en' })).toBe(false);
    expect(takeLocaleFocus({ kind: 'toggle', locale: 'uk' })).toBe(true);
  });

  it('is overwritten by a later mark', () => {
    markLocaleFocus({ kind: 'toggle', locale: 'uk' });
    markLocaleFocus({ kind: 'menu', locale: 'en' });

    expect(takeLocaleFocus({ kind: 'toggle', locale: 'uk' })).toBe(false);
    expect(takeLocaleFocus({ kind: 'menu', locale: 'en' })).toBe(true);
  });

  it('is emptied by clearLocaleFocus', () => {
    markLocaleFocus({ kind: 'menu', locale: 'en' });

    clearLocaleFocus();

    expect(takeLocaleFocus({ kind: 'menu', locale: 'en' })).toBe(false);
  });
});
