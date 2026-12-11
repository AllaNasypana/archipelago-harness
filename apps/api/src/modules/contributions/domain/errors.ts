/** The date of a new or changed Contribution is after today (BR-013). */
export class ContributionDateInFutureError extends Error {}

/** The version or stored date of the Contribution no longer matches the edit (ADR-012). */
export class StaleContributionWriteError extends Error {}
