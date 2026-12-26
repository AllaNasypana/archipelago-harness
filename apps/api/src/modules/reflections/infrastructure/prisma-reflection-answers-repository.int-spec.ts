import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import { insertAnswers } from '../../../../test/support/reflection-answers-fixtures.js';

const insert = (workspaceId: string, weekStart: string, version: number) =>
  db().query(
    'INSERT INTO app.reflection_answers ' +
      '(workspace_id, week_start, went_well, did_not_go_as_planned, will_change_next_week, version) ' +
      "VALUES ($1, $2::date, '', '', '', $3)",
    [workspaceId, weekStart, version],
  );

describe('app.reflection_answers constraints (integration, US-08-06-api)', () => {
  afterEach(cleanIdentity);
  afterAll(closeIdentityDb);

  it.each([
    ['a week that starts on a Tuesday', '2026-03-10', 1],
    ['version 0', '2026-03-09', 0],
  ])('refuses %s (AC-1, AC-3)', async (_name, weekStart, version) => {
    const { workspaceId } = await createUserWithWorkspace();

    await expect(insert(workspaceId, weekStart, version)).rejects.toMatchObject(
      { code: '23514' },
    );
  });

  it('refuses a second row of one Workspace and week (AC-3)', async () => {
    const { workspaceId } = await createUserWithWorkspace();
    await insertAnswers({ workspaceId, weekStart: '2026-03-09' });

    await expect(insert(workspaceId, '2026-03-09', 1)).rejects.toMatchObject({
      code: '23505',
    });
  });
});
