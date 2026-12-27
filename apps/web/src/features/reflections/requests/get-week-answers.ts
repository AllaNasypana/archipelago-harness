import { saveAnswersBodySchema } from '../schemas/save-answers-body-schema';
import type { ReadAnswersOutcome } from '../types';
import { cleanAnswer } from '../utils/answer-text';

/**
 * The answers of a week from the same-origin BFF, their line breaks as a textarea holds them. The
 * failure is a value; nothing is retried here.
 */
export async function getWeekAnswers(
  week: string,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ReadAnswersOutcome> {
  try {
    const response = await fetch(`/api/reflections/weeks/${week}/answers`);
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 401 && redirectIfEnded(body)) return { kind: 'session_ended' };
    const read = saveAnswersBodySchema.safeParse(body);
    if (response.status !== 200 || !read.success) return { kind: 'failed' };
    const { wentWell, didNotGoAsPlanned, willChangeNextWeek, version } = read.data;
    return {
      kind: 'answers',
      answers: {
        wentWell: cleanAnswer(wentWell),
        didNotGoAsPlanned: cleanAnswer(didNotGoAsPlanned),
        willChangeNextWeek: cleanAnswer(willChangeNextWeek),
        version,
      },
    };
  } catch {
    return { kind: 'failed' };
  }
}
