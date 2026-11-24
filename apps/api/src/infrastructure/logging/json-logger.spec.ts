import {
  captureLogs,
  type LogCapture,
} from '../../../test/support/log-capture.js';
import { JsonLogger } from './json-logger.js';

describe('JsonLogger', () => {
  let capture: LogCapture;

  beforeEach(() => {
    capture = captureLogs();
  });

  afterEach(() => {
    capture.restore();
  });

  it('writes one JSON line with fields at the root, an ISO UTC timestamp and no pid (AC-7)', () => {
    new JsonLogger().warn('m', { eventId: 'x' });

    const entries = capture.entries();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      level: 'warn',
      message: 'm',
      eventId: 'x',
    });
    expect(entries[0]?.timestamp).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
    expect(entries[0]).not.toHaveProperty('pid');
  });
});
