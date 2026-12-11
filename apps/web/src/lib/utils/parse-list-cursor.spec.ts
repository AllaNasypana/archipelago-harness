import { parseListCursor } from './parse-list-cursor';

const INVALID_CURSOR = {
  ok: false,
  error: { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } },
};

describe('parseListCursor', () => {
  it('is ok with no cursor for an empty query (AC-7)', () => {
    expect(parseListCursor({})).toEqual({ ok: true, cursor: undefined });
  });

  it.each([
    ['2000 characters', 'x'.repeat(2000)],
    ['Unicode', 'курсор-💡=/+?'],
  ])('keeps one cursor of %s as it is (AC-7)', (_name, cursor) => {
    expect(parseListCursor({ cursor })).toEqual({ ok: true, cursor });
  });

  it.each([
    ['an empty cursor', ''],
    ['a repeated cursor', ['a', 'b']],
    ['a repeated empty cursor', ['', '']],
  ])('refuses %s with invalid_cursor, never dropping it (AC-7)', (_name, cursor) => {
    expect(parseListCursor({ cursor })).toEqual(INVALID_CURSOR);
  });

  it('ignores every other key (AC-7)', () => {
    expect(parseListCursor({ from: '2026-01-01', goalId: 'x', limit: '5', cursor: 'C' })).toEqual({
      ok: true,
      cursor: 'C',
    });
  });
});
