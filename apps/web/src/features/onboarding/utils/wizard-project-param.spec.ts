import { wizardProjectParam } from './wizard-project-param';

describe('wizardProjectParam (US-06-14-web AC-7)', () => {
  it.each([
    ['an absent key', {}, { kind: 'none' }],
    ['an undefined value', { project: undefined }, { kind: 'none' }],
    ['one non-empty value', { project: 'p-1' }, { kind: 'id', id: 'p-1' }],
    [
      'a malformed value, left to the read',
      { project: 'not an id/' },
      { kind: 'id', id: 'not an id/' },
    ],
    ['an empty value', { project: '' }, { kind: 'invalid' }],
    ['a repeated key', { project: ['a', 'b'] }, { kind: 'invalid' }],
    ['another key only', { goal: 'g-1' }, { kind: 'none' }],
  ])('reads %s (AC-7)', (_name, query, expected) => {
    expect(wizardProjectParam(query)).toEqual(expected);
  });
});
