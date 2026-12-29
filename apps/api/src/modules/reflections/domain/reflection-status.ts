export const REFLECTION_STATUSES = ['pending', 'finalized'] as const;

export type ReflectionStatus = (typeof REFLECTION_STATUSES)[number];

/** A past week is pending until it is finalized (D-08-10). */
export function reflectionStatusOf(finalizedAt: Date | null): ReflectionStatus {
  return finalizedAt === null ? 'pending' : 'finalized';
}
