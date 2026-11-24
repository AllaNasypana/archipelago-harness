// @vitest-environment node
import { clientIpFrom } from './client-ip';

const withHeader = (value?: string) =>
  new Headers(value === undefined ? {} : { 'x-forwarded-for': value });

describe('clientIpFrom', () => {
  it.each([
    ['one entry', '203.0.113.7', '203.0.113.7'],
    ['a list: the rightmost entry', '1.1.1.1, 203.0.113.7', '203.0.113.7'],
    ['surrounding spaces', ' a ,  b  ', 'b'],
    ['a value that is not an IP (not validated)', 'not-an-ip', 'not-an-ip'],
  ])('returns the rightmost trimmed entry for %s (AC-7b)', (_name, header, expected) => {
    expect(clientIpFrom(withHeader(header))).toBe(expected);
  });

  it.each([
    ['an empty value', ''],
    ['only separators', ' , '],
    ['a missing header', undefined],
  ])('returns null for %s (AC-7b)', (_name, header) => {
    expect(clientIpFrom(withHeader(header))).toBeNull();
  });
});
