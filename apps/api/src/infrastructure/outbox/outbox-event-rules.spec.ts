import {
  InvalidOutboxEventError,
  type NewOutboxEvent,
} from '../../common/outbox.js';
import {
  assertValidOutboxEvent,
  normalizeLocale,
} from './outbox-event-rules.js';

const ID = '0193d8f0-7b3c-7a1e-8c2d-4f5a6b7c8d9e';
const key40 = `a${'b'.repeat(39)}`;
const key41 = `a${'b'.repeat(40)}`;
const type100 = `a${'b'.repeat(99)}`;
const type101 = `a${'b'.repeat(100)}`;

function rejectionOf(event: unknown): unknown {
  try {
    assertValidOutboxEvent(event as NewOutboxEvent);
  } catch (error) {
    return error;
  }
  return undefined;
}

function expectRejected(event: unknown, rejectedValue: string): void {
  const error = rejectionOf(event);
  expect(error).toBeInstanceOf(InvalidOutboxEventError);
  if (rejectedValue.length > 0) {
    expect((error as Error).message).not.toContain(rejectedValue);
  }
}

describe('assertValidOutboxEvent', () => {
  it.each([
    ['a lowercase UUID id', 'test.email', { userId: ID }],
    ['no ids', 'test.email', {}],
    ['a 40-char key', 'test.email', { [key40]: ID }],
    ['a 100-char type', type100, { userId: ID }],
  ])('accepts %s (AC-2)', (_name, type, ids) => {
    expect(() => assertValidOutboxEvent({ type, ids })).not.toThrow();
  });

  it.each([
    ['an email address', 'alice@example.com'],
    [
      'a base64url token',
      'Zm9vYmFyYmF6cXV4Zm9vYmFyYmF6cXV4Zm9vYmFyYmF6cXV4'.slice(0, 43),
    ],
    ['a URL', 'https://x.test/verify?t=abc'],
    ['an uppercase UUID', ID.toUpperCase()],
    ['a UUID without hyphens', ID.replaceAll('-', '')],
    ['the empty string', ''],
  ])('rejects an id value that is %s (AC-2)', (_name, value) => {
    expectRejected({ type: 'test.email', ids: { userId: value } }, value);
  });

  it.each([['user@x'], ['a/b'], ['UserId'], ['user id'], [key41]])(
    'rejects the id key %s (AC-2)',
    (key) => {
      expectRejected({ type: 'test.email', ids: { [key]: ID } }, key);
    },
  );

  it.each([['a@b.c'], ['https://x'], ['Test'], [type101], ['']])(
    'rejects the type %j (AC-2)',
    (type) => {
      expectRejected({ type, ids: { userId: ID } }, type);
    },
  );

  it.each([[[ID]], [null]])(
    'rejects ids that are not a plain object: %j (AC-2)',
    (ids) => {
      expect(rejectionOf({ type: 'test.email', ids })).toBeInstanceOf(
        InvalidOutboxEventError,
      );
    },
  );
});

describe('normalizeLocale', () => {
  it.each([
    ['en', 'en'],
    ['uk', 'uk'],
  ])('keeps the supported code %s (AC-6)', (locale, expected) => {
    expect(normalizeLocale(locale)).toBe(expected);
  });

  it.each([['de'], ['EN-us'], ['UK'], [' uk'], ['uk '], [''], [undefined]])(
    'turns %j into en (AC-6)',
    (locale) => {
      expect(normalizeLocale(locale)).toBe('en');
    },
  );
});
