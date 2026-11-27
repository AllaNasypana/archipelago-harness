import { searchParamsRecord } from './search-params-record';

describe('searchParamsRecord', () => {
  it('returns an empty record for no parameters (AC-2)', () => {
    expect(searchParamsRecord(new URLSearchParams(''))).toEqual({});
  });

  it('returns a string for a key with one value (AC-2)', () => {
    expect(searchParamsRecord(new URLSearchParams('status=archived'))).toEqual({
      status: 'archived',
    });
  });

  it('keeps an empty value as an empty string (AC-2)', () => {
    expect(searchParamsRecord(new URLSearchParams('status='))).toEqual({ status: '' });
  });

  it('returns an array of all values, in order, for a repeated key (AC-2)', () => {
    expect(searchParamsRecord(new URLSearchParams('status=archived&status=all&x=1'))).toEqual({
      status: ['archived', 'all'],
      x: '1',
    });
  });
});
