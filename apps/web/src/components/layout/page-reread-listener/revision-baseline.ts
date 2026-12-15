export type RevisionState = { baseline: string | null; generation: number };
export type RevisionAnswerEvent = {
  type: 'answer';
  revision: string | null;
  generation: number;
  canCompare: boolean;
  isIdle: boolean;
};
export type RevisionEvent = { type: 'reset' } | RevisionAnswerEvent;
export type RevisionOutcome = 'adopted' | 'same' | 'changed' | 'ignored';
export type RevisionStep = { state: RevisionState; outcome: RevisionOutcome };

/** The baseline table of the revision poll (US-05-16-web): what one event does to the baseline. */
export function nextBaseline(state: RevisionState, event: RevisionEvent): RevisionStep {
  if (event.type === 'reset') {
    return { state: { baseline: null, generation: state.generation + 1 }, outcome: 'ignored' };
  }
  const { revision } = event;
  if (event.generation !== state.generation || !event.canCompare || revision === null) {
    return { state, outcome: 'ignored' };
  }
  if (state.baseline === null)
    return { state: { ...state, baseline: revision }, outcome: 'adopted' };
  if (state.baseline === revision) return { state, outcome: 'same' };
  if (!event.isIdle) return { state, outcome: 'ignored' };
  return { state: { ...state, baseline: revision }, outcome: 'changed' };
}
