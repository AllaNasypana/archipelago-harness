export type LoadMoreState = 'idle' | 'pending' | 'blocked' | 'failed';

/** Where the focus goes once the last page is in: only if it was on the control that loaded it (D-03-44). */
export type LoadMoreFocusPlan = {
  key: string;
  firstNewIndex: number;
  movedAway: boolean;
  stop: () => void;
};
