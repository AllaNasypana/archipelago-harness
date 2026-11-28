import { decodeCursor, encodeCursor } from './cursor.js';

const b64url = (text: string) => Buffer.from(text).toString('base64url');

describe('cursor codec (AC-5, AC-6, ADR-013)', () => {
  it.each([
    [[1, 'Health', '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11']],
    [[2, "Здоров'я", 'x']],
    [[3, 'здоров’я 😀', 'x']],
    [[]],
  ])('round-trips %j (AC-5)', (values) => {
    expect(decodeCursor(encodeCursor(values))).toEqual(values);
  });

  it('encodes as unpadded base64url of the JSON array (AC-5)', () => {
    expect(encodeCursor([1, 'a'])).toBe(b64url('[1,"a"]'));
    expect(encodeCursor([1, 'a?>'])).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each([
    ['empty', ''],
    ['padded', `${b64url('[1,"a"]')}=`],
    ['standard alphabet', Buffer.from([0xfb, 0xff]).toString('base64')],
    ['stray characters', '!!!'],
    ['whitespace inside', ` ${b64url('[1]')}`],
    ['not JSON', b64url('{nope')],
    ['JSON object', b64url('{"a":1}')],
    ['JSON string', b64url('"a"')],
    ['JSON null', b64url('null')],
    ['JSON number', b64url('1')],
  ])('answers null for %s and never throws (AC-6)', (_name, raw) => {
    expect(decodeCursor(raw)).toBeNull();
  });
});
