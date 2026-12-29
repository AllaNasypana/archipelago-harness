import { reflectionAnswerVectors } from '@archipelago/shared/validation-vectors';
import { saveAnswersBodySchema } from './save-answers-body-schema';

const FIELDS = ['wentWell', 'didNotGoAsPlanned', 'willChangeNextWeek'] as const;
const body = { wentWell: 'a', didNotGoAsPlanned: 'b', willChangeNextWeek: 'c', version: 1 };
const accepts = (value: unknown) => saveAnswersBodySchema.safeParse(value).success;

describe.each(FIELDS)('the body schema, %s (Form)', (name) => {
  it.each(reflectionAnswerVectors.accept)('accepts and keeps $note (Form)', ({ value }) => {
    const sent = { ...body, [name]: value };

    expect(saveAnswersBodySchema.parse(sent)).toEqual(sent);
  });

  it.each(reflectionAnswerVectors.reject)('refuses $note (Form)', ({ value }) => {
    expect(accepts({ ...body, [name]: value })).toBe(false);
  });

  it.each([null, 1, undefined])('refuses %s as the answer (Form)', (value) => {
    expect(accepts({ ...body, [name]: value })).toBe(false);
  });
});

describe('the body schema, version (Form)', () => {
  it.each([0, 2_147_483_647])('accepts %s (Form)', (version) => {
    expect(accepts({ ...body, version })).toBe(true);
  });

  it.each([-1, 1.5, 2_147_483_648, '1', undefined])('refuses %s (Form)', (version) => {
    expect(accepts({ ...body, version })).toBe(false);
  });
});
