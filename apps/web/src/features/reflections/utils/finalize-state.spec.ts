import type { AutosaveStatus } from '../types';
import { finalizeRowStateOf } from './finalize-state';

type Input = Parameters<typeof finalizeRowStateOf>[0];

const stateOf = (input: Partial<Input> = {}) =>
  finalizeRowStateOf({
    reviewStatus: 'pending',
    isConfirmed: false,
    answersVersion: 3,
    saveState: 'untouched',
    ...input,
  });

describe('finalizeRowStateOf (AC-1)', () => {
  it.each<[string, AutosaveStatus, string]>([
    ['untouched answers', 'untouched', 'ready'],
    ['saved answers', 'saved', 'ready'],
    ['an answer waiting for its save', 'waiting', 'saving'],
    ['an answer being saved', 'saving', 'saving'],
    ['a failed save', 'failed', 'failed'],
    ['a conflict', 'conflict', 'conflict'],
    ['locked answers', 'locked', 'none'],
  ])('reads %s (%s) as %s (AC-1)', (_name, saveState, state) => {
    expect(stateOf({ saveState })).toBe(state);
  });

  it('is ready for a week without saved answers, whose version is 0 (AC-1)', () => {
    expect(stateOf({ answersVersion: 0 })).toBe('ready');
  });

  it('is loading while no answers are held (AC-1)', () => {
    expect(stateOf({ answersVersion: null })).toBe('loading');
  });

  it.each<[string, Partial<Input>]>([
    ['an unread review', { reviewStatus: null }],
    ['a finalized review', { reviewStatus: 'finalized' }],
    ['a confirmed finalization', { isConfirmed: true }],
  ])('has no row for %s, whatever the answers say (AC-1)', (_name, input) => {
    expect(stateOf({ ...input, answersVersion: null })).toBe('none');
    expect(stateOf({ ...input, saveState: 'failed' })).toBe('none');
  });

  it('has no row for locked answers that are not held (AC-1)', () => {
    expect(stateOf({ saveState: 'locked', answersVersion: null })).toBe('none');
  });
});
