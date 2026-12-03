import { createGoalSchema } from '../schemas/create-goal-schema';
import { updateGoalSchema } from '../schemas/update-goal-schema';
import { goalResolver } from './goal-resolver';

const PROJECT_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const valid = {
  name: 'Health',
  projectId: PROJECT_ID,
  priority: 'P1',
  description: '',
  deadline: '',
};
const options = { fields: {}, shouldUseNativeValidation: false } as never;

const resolve = (
  values: Record<string, unknown>,
  deadline: { value: string; badInput: boolean } = { value: '', badInput: false },
) => goalResolver(createGoalSchema, () => deadline)(values as never, undefined, options);

describe('goalResolver with the Create schema (AC-2, D-03-19)', () => {
  it('yields the normalized values and no errors for a valid form (AC-2)', async () => {
    const result = await resolve({ ...valid, name: ' Health  Plan ', description: ' Notes ' });

    expect(result.errors).toEqual({});
    expect(result.values).toMatchObject({
      name: 'Health Plan',
      description: 'Notes',
      deadline: null,
    });
  });

  it('keeps a complete Deadline (AC-2)', async () => {
    const result = await resolve(
      { ...valid, deadline: '2026-06-15' },
      { value: '2026-06-15', badInput: false },
    );

    expect(result.errors).toEqual({});
    expect(result.values).toMatchObject({ deadline: '2026-06-15' });
  });

  it('adds calendar_date on deadline for a partly typed date and yields no values (AC-2)', async () => {
    const result = await resolve(valid, { value: '', badInput: true });

    expect(result.errors).toMatchObject({ deadline: { message: 'calendar_date' } });
    expect(result.values).toEqual({});
  });

  it('keeps the other errors of the same submit beside calendar_date (AC-2)', async () => {
    const result = await resolve(
      { ...valid, name: 'A', projectId: '', priority: null },
      { value: '', badInput: true },
    );

    expect(result.errors).toMatchObject({
      name: { message: 'min_length' },
      projectId: { message: 'is_uuid' },
      priority: { message: 'is_in' },
      deadline: { message: 'calendar_date' },
    });
  });

  it('reports a typed but impossible date from the schema as calendar_date (AC-2)', async () => {
    const result = await resolve(
      { ...valid, deadline: '2026-02-30' },
      { value: '2026-02-30', badInput: false },
    );

    expect(result.errors).toMatchObject({ deadline: { message: 'calendar_date' } });
  });

  it('reads the Deadline at each submit, not once (AC-2)', async () => {
    let badInput = true;
    const resolver = goalResolver(createGoalSchema, () => ({ value: '', badInput }));

    const first = await resolver(valid as never, undefined, options);
    badInput = false;
    const second = await resolver(valid as never, undefined, options);

    expect(first.errors).toMatchObject({ deadline: { message: 'calendar_date' } });
    expect(second.errors).toEqual({});
  });
});

const validEdit = { name: 'Health', priority: 'P1', description: '', deadline: '' };
const resolveEdit = (
  values: Record<string, unknown>,
  deadline: { value: string; badInput: boolean } = { value: '', badInput: false },
) => goalResolver(updateGoalSchema, () => deadline)(values as never, undefined, options);

describe('goalResolver with the Edit schema (AC-2, D-03-19)', () => {
  it('yields the normalized values, an empty Deadline as null, and no errors (AC-2)', async () => {
    const result = await resolveEdit({ ...validEdit, name: ' Health  Plan ' });

    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      name: 'Health Plan',
      priority: 'P1',
      description: null,
      deadline: null,
    });
  });

  it('adds calendar_date on deadline for a partly typed date and yields no values (AC-2)', async () => {
    const result = await resolveEdit(validEdit, { value: '', badInput: true });

    expect(result.errors).toMatchObject({ deadline: { message: 'calendar_date' } });
    expect(result.values).toEqual({});
  });

  it('keeps the other errors of the same submit beside calendar_date and has no projectId error (AC-2)', async () => {
    const result = await resolveEdit(
      { ...validEdit, name: 'A', priority: null },
      { value: '', badInput: true },
    );

    expect(result.errors).toMatchObject({
      name: { message: 'min_length' },
      priority: { message: 'is_in' },
      deadline: { message: 'calendar_date' },
    });
    expect(result.errors).not.toHaveProperty('projectId');
  });

  it('reports an impossible typed date from the schema as calendar_date (AC-2)', async () => {
    const result = await resolveEdit(
      { ...validEdit, deadline: '2026-02-30' },
      { value: '2026-02-30', badInput: false },
    );

    expect(result.errors).toMatchObject({ deadline: { message: 'calendar_date' } });
  });
});
