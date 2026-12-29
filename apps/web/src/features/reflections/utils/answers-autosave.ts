import { trackSave } from '@/lib/utils/running-saves';
import { ANSWER_FIELDS } from '../constants';
import type { AnswersAutosave, AutosaveSnapshot, SaveAnswersOutcome, WeekAnswers } from '../types';

const hasSameTexts = (one: WeekAnswers, other: WeekAnswers) =>
  ANSWER_FIELDS.every((field) => one[field] === other[field]);

/**
 * The save states of one opening of a week, one save at a time. It lives outside React because a
 * save and the one that follows it go on after the page is left.
 */
export function createAnswersAutosave({
  send,
  onLocked,
}: {
  send: (answers: WeekAnswers) => Promise<SaveAnswersOutcome>;
  onLocked: () => void;
}): AnswersAutosave {
  const listeners = new Set<() => void>();
  let snapshot: AutosaveSnapshot = { answers: null, status: 'untouched', isRetrying: false };
  /** Changed and not yet sent. */
  let isWaiting = false;
  /** The waiting text goes out as soon as the running save ends. */
  let isFollowing = false;
  let isSaving = false;
  let isLeft = false;
  /** The review says Finalized; a conflict then becomes the lock. */
  let isFinalized = false;
  /** The saves sent with the present base version; the server may hold any of them. */
  let sent: WeekAnswers[] = [];

  function update(next: Partial<AutosaveSnapshot>) {
    snapshot = { ...snapshot, ...next };
    listeners.forEach((listener) => listener());
  }

  function takeBase(answers: WeekAnswers) {
    sent = [];
    update({ answers });
  }

  /** Shows how a save ended, unless text waits; `true` when that text goes out at once. */
  function end(status: 'saved' | 'failed'): boolean {
    update({ status: isWaiting ? 'waiting' : status, isRetrying: false });
    return isFollowing;
  }

  /** Applies the outcome of a save; `true` when another one follows it. */
  function apply(outcome: SaveAnswersOutcome, answers: WeekAnswers): boolean {
    if (outcome.kind === 'saved') {
      takeBase({ ...answers, version: outcome.version });
      return end('saved');
    }
    if (outcome.kind === 'finalized') {
      isWaiting = false;
      update({ status: 'locked', isRetrying: false });
      if (!isLeft) onLocked();
      return false;
    }
    const current = outcome.kind === 'stale' ? outcome.current : null;
    if (!current) return end('failed');
    if (!sent.some((save) => hasSameTexts(save, current))) {
      // Changed elsewhere: the text stays in the fields, and nothing of it is sent any more.
      isWaiting = false;
      isFollowing = false;
      update({ status: isFinalized ? 'locked' : 'conflict', isRetrying: false });
      return false;
    }
    // The server holds a save of this page (C4): its version is safe to take.
    takeBase({ ...answers, version: current.version });
    isWaiting = !hasSameTexts(answers, current);
    isFollowing = isWaiting;
    return isFollowing || end('saved');
  }

  async function saveInTurn() {
    let isMore = true;
    while (isMore && snapshot.answers) {
      const answers = snapshot.answers;
      isWaiting = false;
      isFollowing = false;
      sent.push(answers);
      update({ status: 'saving' });
      const outcome = await send(answers);
      // The page is being replaced: nothing changes and nothing more is sent.
      if (outcome.kind === 'session_ended') return;
      // The fields may have changed while the save ran.
      isMore = apply(outcome, snapshot.answers);
    }
    isSaving = false;
  }

  function save() {
    isSaving = true;
    trackSave(saveInTurn());
  }

  function flush() {
    if (!isWaiting) return;
    if (isSaving) isFollowing = true;
    else save();
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    receive(read) {
      const { answers, status } = snapshot;
      if (!answers) return takeBase(read);
      const isSettled = status === 'untouched' || status === 'saved';
      if (isSettled && read.version > answers.version) takeBase(read);
    },
    change(field, text) {
      const { answers, status } = snapshot;
      const isReadOnly = status === 'conflict' || status === 'locked';
      if (!answers || isReadOnly || answers[field] === text) return;
      isWaiting = true;
      isFollowing = false;
      update({ answers: { ...answers, [field]: text }, status: isSaving ? 'saving' : 'waiting' });
    },
    flush,
    retry() {
      if (snapshot.status !== 'failed') return;
      update({ isRetrying: true });
      save();
    },
    takeLatest(read) {
      if (isLeft || snapshot.status !== 'conflict') return false;
      if (read) {
        takeBase(read);
        update({ status: 'untouched' });
      }
      return true;
    },
    markFinalized() {
      isFinalized = true;
      if (snapshot.status === 'conflict') update({ status: 'locked' });
    },
    enter() {
      isLeft = false;
    },
    leave() {
      isLeft = true;
      flush();
    },
  };
}
