import { AnswerTooLongError } from './errors.js';

export type WeekAnswers = {
  wentWell: string;
  didNotGoAsPlanned: string;
  willChangeNextWeek: string;
};

/** UTF-16 units of one answer as sent (BR-031). */
export const MAX_ANSWER_LENGTH = 2000;

export function assertAnswersWithinLimit(answers: WeekAnswers): void {
  const { wentWell, didNotGoAsPlanned, willChangeNextWeek } = answers;
  const tooLong = [wentWell, didNotGoAsPlanned, willChangeNextWeek].some(
    (answer) => answer.length > MAX_ANSWER_LENGTH,
  );
  if (tooLong) throw new AnswerTooLongError();
}
