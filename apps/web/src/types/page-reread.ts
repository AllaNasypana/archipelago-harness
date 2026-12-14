/** What the page re-read store remembers about a query a return to the tab refetched. */
export type BackgroundMark = {
  phase: 'pending' | 'settled';
  dataUpdatedAt: number;
  errorUpdateCount: number;
  /** The query shows data kept after a background failure; it stays kept while it refetches. */
  isKept?: true;
};

export type RereadSnapshot = {
  isHeld: boolean;
  marks: ReadonlyMap<string, BackgroundMark>;
};

/** The query state a mark is taken from. */
export type MarkedQueryState = Pick<BackgroundMark, 'dataUpdatedAt' | 'errorUpdateCount'>;
