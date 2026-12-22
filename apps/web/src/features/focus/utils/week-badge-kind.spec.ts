import { weekView } from '@/test/fixtures/week-view';
import { weekBadgeKind } from './week-badge-kind';

describe('weekBadgeKind (US-06-19-web AC-5)', () => {
  it.each([
    ['the current week', { kind: 'current' }, 'current'],
    ['a plannable future week', { kind: 'future', plannable: true }, 'future'],
    ['a future week that is not plannable', { kind: 'future', plannable: false }, 'beyond'],
    ['a past week that is not finalized', { kind: 'past', plannable: false }, 'past'],
    ['a finalized past week', { kind: 'past', plannable: false, finalized: true }, 'finalized'],
  ] as const)('names %s %s (AC-5)', (_name, patch, kind) => {
    expect(weekBadgeKind(weekView(patch))).toBe(kind);
  });
});
