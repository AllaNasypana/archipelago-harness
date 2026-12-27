/** The figures of the Focus and Unplanned cards, or why there are none. */
export type SummaryShares =
  | { reason: 'noPlan' | 'noActual' }
  | {
      reason: null;
      focus: number;
      focusMinutes: number;
      unplanned: number;
      unplannedMinutes: number;
    };
