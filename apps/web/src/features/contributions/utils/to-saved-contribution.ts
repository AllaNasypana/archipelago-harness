import type { SavedContribution } from '../types';

/** The saved fields of the BFF Create answer; `null` when it is not that (the save stands, no line). */
export function toSavedContribution(body: unknown): SavedContribution | null {
  if (typeof body !== 'object' || body === null) return null;
  const { date, goalId, projectId, weekStart, weekEnd } = body as Record<string, unknown>;
  if (typeof date !== 'string' || typeof goalId !== 'string' || typeof projectId !== 'string') {
    return null;
  }
  const hasWeek = typeof weekStart === 'string' && typeof weekEnd === 'string';
  return { date, goalId, projectId, week: hasWeek ? { weekStart, weekEnd } : null };
}
