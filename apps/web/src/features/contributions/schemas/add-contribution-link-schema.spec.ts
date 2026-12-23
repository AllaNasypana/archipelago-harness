import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { addContributionLinkSchema } from './add-contribution-link-schema';

const parse = (query: string) =>
  addContributionLinkSchema.parse(searchParamsRecord(new URLSearchParams(query))).dialog;

describe('addContributionLinkSchema (US-07-04-web AC-1, AC-3)', () => {
  it('accepts the value that asks for Add Contribution, beside other parameters (AC-1)', () => {
    expect(parse('dialog=add&from=2026-12-07')).toBe('add');
  });

  it.each([
    ['another value', 'dialog=edit'],
    ['another case', 'dialog=Add'],
    ['an empty value', 'dialog='],
    ['a repeated key', 'dialog=add&dialog=add'],
    ['no parameter', 'from=2026-12-07'],
  ])('gives no value for %s (AC-3)', (_name, query) => {
    expect(parse(query)).toBeUndefined();
  });
});
