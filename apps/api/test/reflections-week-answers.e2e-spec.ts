import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { vi } from 'vitest';
import { ReflectionAnswersRepository } from '../src/modules/reflections/application/reflection-answers-repository.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import { answersRowsOf } from './support/reflection-answers-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import {
  finalizeWeek,
  insertWeek,
  weekRowsOf,
} from './support/week-fixtures.js';

// Wednesday: the current week starts on 2026-03-16.
const START = new Date('2026-03-18T12:00:00.123Z');
const PAST = '2026-03-09';
const CURRENT = '2026-03-16';
const BEFORE_FIRST = '2026-02-23';
const HISTORY = [{ timeZone: 'UTC', effectiveFromWeek: '2026-03-02' }];
const MARKER = 'private-reflection-marker';

const answers = (suffix = '') => ({
  wentWell: 'Shipped' + suffix,
  didNotGoAsPlanned: 'Slept late' + suffix,
  willChangeNextWeek: 'Start earlier' + suffix,
});
const BLANK = {
  wentWell: '',
  didNotGoAsPlanned: '',
  willChangeNextWeek: '',
};
const rowOf = (sent: ReturnType<typeof answers>, version: number) => ({
  week_start: PAST,
  went_well: sent.wentWell,
  did_not_go_as_planned: sent.didNotGoAsPlanned,
  will_change_next_week: sent.willChangeNextWeek,
  version,
});
const TOO_LONG = 'a'.repeat(2001);

describe('GET and PUT /api/v1/reflections/weeks/{week}/answers (e2e, US-08-06-api)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createE2eApp({
      clock: new FakeClock(START),
      hasher: new FakePasswordHasher(),
    });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  afterEach(cleanIdentity);

  const pathOf = (week: string) =>
    '/api/v1/reflections/weeks/' + week + '/answers';
  const read = (token: string | undefined, week: string) =>
    getWith(app, pathOf(week), token);
  const put = (token: string | undefined, week: string, body: object) => {
    const call = request(app.getHttpServer()).put(pathOf(week));
    return (token ? call.set('Authorization', 'Bearer ' + token) : call).send(
      body,
    );
  };
  const user = () => weekCaller(app, HISTORY);

  /** A save that must be accepted; answers its body. */
  async function save(
    caller: WeekCaller,
    version: number,
    sent = answers(),
  ): Promise<object> {
    const response = await put(caller.token, PAST, { ...sent, version });
    expect(response.status).toBe(200);
    return response.body as object;
  }

  async function readBody(caller: WeekCaller): Promise<object> {
    const response = await read(caller.token, PAST);
    expect(response.status).toBe(200);
    return response.body as object;
  }

  describe('saving and reading (AC-1, AC-2)', () => {
    it('raises the version with each save and reads the latest answers back (AC-1)', async () => {
      const caller = await user();

      expect(await save(caller, 0)).toEqual({ ...answers(), version: 1 });
      expect(await readBody(caller)).toEqual({ ...answers(), version: 1 });
      expect(await save(caller, 1, answers(' 2'))).toEqual({
        ...answers(' 2'),
        version: 2,
      });
      expect(await readBody(caller)).toEqual({ ...answers(' 2'), version: 2 });
    });

    it('stores each answer exactly as sent, in its own field (AC-1)', async () => {
      const caller = await user();
      const sent = {
        wentWell: '  spaces at both ends  \n',
        didNotGoAsPlanned: 'one\r\ntwo\tthree',
        willChangeNextWeek: 'Наступного тижня 🎯',
      };

      expect(await save(caller, 0, sent)).toEqual({ ...sent, version: 1 });
      expect(await readBody(caller)).toEqual({ ...sent, version: 1 });
    });

    it('saves three blank answers, and raises the version for an unchanged save (AC-1)', async () => {
      const caller = await user();

      expect(await save(caller, 0, BLANK)).toEqual({ ...BLANK, version: 1 });
      expect(await save(caller, 1, BLANK)).toEqual({ ...BLANK, version: 2 });
    });

    it('answers three empty strings, version 0 and no-store when nothing is stored, and creates no row (AC-2)', async () => {
      const caller = await user();

      const response = await read(caller.token, PAST);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ...BLANK, version: 0 });
      expect(response.headers['cache-control']).toBe('no-store');
      expect(await weekRowsOf(caller.workspaceId)).toEqual([]);
      expect(await answersRowsOf(caller.workspaceId)).toEqual([]);
    });

    it('reads the same answers and version after the finalization (AC-2)', async () => {
      const caller = await user();
      await save(caller, 0);
      await finalizeWeek(caller.workspaceId, PAST);

      expect(await readBody(caller)).toEqual({ ...answers(), version: 1 });
    });
  });

  describe('a stale save (AC-3)', () => {
    it.each([
      ['0 with answers stored', 0],
      ['a lower version', 1],
      ['a higher version', 3],
    ])(
      'refuses %s and keeps the stored answers (AC-3)',
      async (_name, version) => {
        const caller = await user();
        await save(caller, 0);
        await save(caller, 1);

        const response = await put(caller.token, PAST, {
          ...answers(' stale'),
          version,
        });

        expect(response.status).toBe(409);
        expect(response.body).toEqual({ code: 'stale_write' });
        expect(await answersRowsOf(caller.workspaceId)).toEqual([
          rowOf(answers(), 2),
        ]);
      },
    );

    it('refuses version 1 with nothing stored, and leaves no week row (AC-3)', async () => {
      const caller = await user();

      const response = await put(caller.token, PAST, {
        ...answers(),
        version: 1,
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await answersRowsOf(caller.workspaceId)).toEqual([]);
      expect(await weekRowsOf(caller.workspaceId)).toEqual([]);
    });

    it('applies a save once when the same body is sent again (AC-3, ADR-016)', async () => {
      const caller = await user();
      await save(caller, 0);
      await save(caller, 1, answers(' 2'));

      const response = await put(caller.token, PAST, {
        ...answers(' 2'),
        version: 1,
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'stale_write' });
      expect(await answersRowsOf(caller.workspaceId)).toEqual([
        rowOf(answers(' 2'), 2),
      ]);
    });
  });

  it('names exactly the two refused answers and keeps the stored row (AC-4)', async () => {
    const caller = await user();
    await save(caller, 0);

    const response = await put(caller.token, PAST, {
      ...answers(),
      wentWell: TOO_LONG,
      didNotGoAsPlanned: 'a\x00',
      version: 1,
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'validation_failed',
      fieldErrors: {
        wentWell: ['max_length'],
        didNotGoAsPlanned: ['control_characters'],
      },
    });
    expect(await answersRowsOf(caller.workspaceId)).toEqual([
      rowOf(answers(), 1),
    ]);
  });

  describe('a week that cannot be saved (AC-5)', () => {
    it('refuses a finalized week with answers and keeps them (AC-5, E9)', async () => {
      const caller = await user();
      await save(caller, 0);
      await finalizeWeek(caller.workspaceId, PAST);

      const response = await put(caller.token, PAST, {
        ...answers(' late'),
        version: 1,
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
      expect(await answersRowsOf(caller.workspaceId)).toEqual([
        rowOf(answers(), 1),
      ]);
    });

    it('refuses a finalized week without answers and stores none (AC-5, E9)', async () => {
      const caller = await user();
      await insertWeek(caller.workspaceId, PAST, true);

      const response = await put(caller.token, PAST, {
        ...answers(),
        version: 0,
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
      expect(await answersRowsOf(caller.workspaceId)).toEqual([]);
    });

    it.each([
      ['no date', 'tomorrow', 'calendar_date'],
      ['a Tuesday', '2026-03-10', 'monday'],
      ['the current week', CURRENT, 'week_not_reviewable'],
      ['a future week', '2026-03-23', 'week_not_reviewable'],
      ['a week before the first one', BEFORE_FIRST, 'week_not_reviewable'],
    ])(
      'refuses the read and the save of %s and creates no row (AC-5, E7, E8)',
      async (_name, week, rule) => {
        const caller = await user();
        const refusal = {
          code: 'validation_failed',
          fieldErrors: { week: [rule] },
        };

        const got = await read(caller.token, week);
        const saved = await put(caller.token, week, {
          ...answers(),
          version: 0,
        });

        expect(got.status).toBe(400);
        expect(got.body).toEqual(refusal);
        expect(saved.status).toBe(400);
        expect(saved.body).toEqual(refusal);
        expect(await answersRowsOf(caller.workspaceId)).toEqual([]);
        expect(await weekRowsOf(caller.workspaceId)).toEqual([]);
      },
    );

    it('names an answer over the limit before the current week (AC-5, E1 before E8)', async () => {
      const caller = await user();

      const response = await put(caller.token, CURRENT, {
        ...answers(),
        wentWell: TOO_LONG,
        version: 0,
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { wentWell: ['max_length'] },
      });
    });

    it('refuses a finalized week before the first one as not reviewable (AC-5, E8 before E9)', async () => {
      const caller = await user();
      await insertWeek(caller.workspaceId, BEFORE_FIRST, true);

      const response = await put(caller.token, BEFORE_FIRST, {
        ...answers(),
        version: 0,
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { week: ['week_not_reviewable'] },
      });
    });

    it('refuses a finalized week with a stale version as finalized (AC-5, E9 before E10)', async () => {
      const caller = await user();
      await insertWeek(caller.workspaceId, PAST, true);

      const response = await put(caller.token, PAST, {
        ...answers(),
        version: 7,
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'week_finalized' });
    });
  });

  it('keeps the answers of two Workspaces apart for the same week (AC-6)', async () => {
    const first = await user();
    const second = await user();
    await save(first, 0, answers(' first'));
    await save(second, 0, answers(' second'));
    await save(second, 1, answers(' second again'));

    expect(await readBody(first)).toEqual({
      ...answers(' first'),
      version: 1,
    });
    expect(await readBody(second)).toEqual({
      ...answers(' second again'),
      version: 2,
    });
  });

  describe('no answer text in the logs (AC-7)', () => {
    let logs: LogCapture | undefined;

    afterEach(() => logs?.restore());

    it('writes no answer on a save, a read or a refusal (AC-7)', async () => {
      const caller = await user();
      const sent = answers(' ' + MARKER);
      logs = captureLogs();

      await save(caller, 0, sent);
      await readBody(caller);
      const statuses: number[] = [];
      const refused = async (body: object) =>
        statuses.push((await put(caller.token, PAST, body)).status);
      await refused({ ...sent, wentWell: MARKER + TOO_LONG, version: 1 });
      await refused({ ...sent, wentWell: MARKER + '\x00', version: 1 });
      await refused({ ...sent, version: 0 });
      await finalizeWeek(caller.workspaceId, PAST);
      await refused({ ...sent, version: 1 });

      expect(statuses).toEqual([400, 400, 409, 409]);
      expect(logs.raw()).not.toContain(MARKER);
    });

    it('writes no answer when the write fails with 500 (AC-7)', async () => {
      const caller = await user();
      expect(await readBody(caller)).toEqual({ ...BLANK, version: 0 });
      const repository = app.get(ReflectionAnswersRepository, {
        strict: false,
      });
      const failing = vi
        .spyOn(repository, 'insertFirst')
        .mockRejectedValueOnce(new Error('write failed: ' + MARKER));
      logs = captureLogs();
      try {
        const response = await put(caller.token, PAST, {
          ...answers(' ' + MARKER),
          version: 0,
        });

        expect(response.status).toBe(500);
        expect(response.body).toEqual({ code: 'internal_error' });
        expect(logs.raw()).toContain('request failed');
        expect(logs.raw()).not.toContain(MARKER);
      } finally {
        failing.mockRestore();
      }
    });
  });

  describe('session and server errors (E11, E12)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])(
      'answers 401 session_invalid before the request is validated, with %s (E11)',
      async (_name, token) => {
        const got = await read(token, '2026-03-10');
        const saved = await put(token, PAST, {
          ...answers(),
          wentWell: TOO_LONG,
          version: 0,
        });

        expect(got.status).toBe(401);
        expect(got.body).toEqual({ code: 'session_invalid' });
        expect(saved.status).toBe(401);
        expect(saved.body).toEqual({ code: 'session_invalid' });
      },
    );

    it('answers 500 internal_error for a Workspace without a timezone entry (E12)', async () => {
      const caller = await weekCaller(app, []);

      const got = await read(caller.token, PAST);
      const saved = await put(caller.token, PAST, {
        ...answers(),
        version: 0,
      });

      expect(got.status).toBe(500);
      expect(got.body).toEqual({ code: 'internal_error' });
      expect(saved.status).toBe(500);
      expect(saved.body).toEqual({ code: 'internal_error' });
    });
  });
});
