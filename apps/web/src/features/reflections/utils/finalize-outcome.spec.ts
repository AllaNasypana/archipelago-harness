import type { FinalizeAttempt, FinalizeReview } from '../types';
import { finalizeOutcomeOf } from './finalize-outcome';

type Input = Parameters<typeof finalizeOutcomeOf>[0];

const attempt = (overrides: Partial<FinalizeAttempt> = {}): FinalizeAttempt => ({
  confirmation: { reviewVersion: 'review-1', answersVersion: 3 },
  isRetry: false,
  isPending: false,
  answer: 'failed',
  isOffline: false,
  isEdited: false,
  judged: { answersVersion: 3 },
  ...overrides,
});
const review = (overrides: Partial<FinalizeReview> = {}): FinalizeReview => ({
  weekStart: '2026-11-16',
  weekEnd: '2026-11-22',
  status: 'pending',
  reviewVersion: 'review-1',
  ...overrides,
});
const outcomeOf = (
  overrides: Partial<FinalizeAttempt> = {},
  input: Partial<Omit<Input, 'attempt'>> = {},
) =>
  finalizeOutcomeOf({
    attempt: attempt(overrides),
    review: review(),
    answersVersion: 3,
    saveState: 'untouched',
    ...input,
  });

const changed = review({ reviewVersion: 'review-2' });
const unjudged = { judged: null };
const NONE = { kind: 'none', banner: null };
const CONFLICT = { kind: 'conflict', banner: 'changed' };
const ERROR = { kind: 'error', banner: 'failed' };
const ENDED = { kind: 'ended', banner: null };

describe('finalizeOutcomeOf (US-08-10-web AC-1, AC-2, AC-5, AC-6)', () => {
  it.each<[string, () => unknown, object]>([
    [
      'no attempt',
      () =>
        finalizeOutcomeOf({
          attempt: null,
          review: review(),
          answersVersion: 3,
          saveState: 'untouched',
        }),
      NONE,
    ],
    ['a finalized review', () => outcomeOf({}, { review: review({ status: 'finalized' }) }), NONE],
    ['locked answers', () => outcomeOf({}, { saveState: 'locked' }), NONE],
    ['a call under way', () => outcomeOf({ isPending: true, answer: null, ...unjudged }), NONE],
    [
      'an unread review',
      () => outcomeOf({ isOffline: true }, { review: null }),
      { kind: 'loadError', banner: null },
    ],
    [
      'a failed call not judged, offline',
      () => outcomeOf({ isOffline: true, ...unjudged }),
      { kind: 'unchecked', banner: 'unchecked' },
    ],
    [
      'a failed call not judged, online, with a changed review',
      () => outcomeOf(unjudged, { review: changed }),
      { kind: 'unchecked', banner: null },
    ],
    [
      'an edit under a failed call not judged',
      () => outcomeOf({ isOffline: true, isEdited: true, ...unjudged }),
      { kind: 'unchecked', banner: 'unchecked' },
    ],
    [
      'a refused call not judged, offline',
      () => outcomeOf({ answer: 'refused', isOffline: true, ...unjudged }),
      { kind: 'unchecked', banner: 'changedOffline' },
    ],
    [
      'a refused call not judged, online',
      () => outcomeOf({ answer: 'refused', ...unjudged }),
      { kind: 'unchecked', banner: null },
    ],
    ['a refused call with unchanged versions', () => outcomeOf({ answer: 'refused' }), CONFLICT],
    [
      'a refused call, edited, with the confirmed versions',
      () => outcomeOf({ answer: 'refused', isEdited: true }),
      CONFLICT,
    ],
    ['a failed call, a changed review', () => outcomeOf({}, { review: changed }), CONFLICT],
    ['a failed call, changed answers held', () => outcomeOf({}, { answersVersion: 4 }), CONFLICT],
    [
      'a failed call, changed answers in the read of the judgement',
      () => outcomeOf({ judged: { answersVersion: 4 } }),
      CONFLICT,
    ],
    [
      'an edit, then a newer version',
      () => outcomeOf({ isEdited: true }, { answersVersion: 4 }),
      ENDED,
    ],
    ['an edit not saved yet', () => outcomeOf({ isEdited: true }, { saveState: 'waiting' }), ENDED],
    ['a failed call with both versions as confirmed', () => outcomeOf(), ERROR],
    [
      'a failed call whose answers were not read',
      () => outcomeOf({ judged: { answersVersion: null } }, { answersVersion: null }),
      ERROR,
    ],
  ])('for %s', (_name, run, expected) => {
    expect(run()).toEqual(expected);
  });
});
