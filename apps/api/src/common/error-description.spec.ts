import { describeError, lastErrorOf } from './error-description.js';

const RAW = 'to alice@example.com https://x.test/?t=tok123 Hello';

describe('describeError', () => {
  it('uses the error class and its string code (AC-7)', () => {
    const error = Object.assign(new Error(RAW), { code: 'EAUTH' });

    expect(describeError(error)).toEqual({
      errorClass: 'Error',
      errorCode: 'EAUTH',
    });
  });

  it('falls back to the SMTP response code (AC-7)', () => {
    const error = Object.assign(new Error(RAW), { responseCode: 550 });

    expect(describeError(error)).toEqual({
      errorClass: 'Error',
      errorCode: '550',
    });
  });

  it('replaces a name that is not an identifier with Error (AC-7)', () => {
    const error = Object.assign(new Error(RAW), { name: 'x@y.z' });

    expect(describeError(error).errorClass).toBe('Error');
  });

  it.each([['alice@example.com'], ['https://x'], ['tok 123']])(
    'replaces the code %j with UNKNOWN (AC-7)',
    (code) => {
      const error = Object.assign(new Error(RAW), { code });

      expect(describeError(error).errorCode).toBe('UNKNOWN');
    },
  );

  it('describes a thrown string as NonError (AC-7)', () => {
    expect(describeError(RAW)).toEqual({
      errorClass: 'NonError',
      errorCode: 'UNKNOWN',
    });
  });

  it('never carries the message, and last_error is class:code (AC-7)', () => {
    const error = Object.assign(new Error(RAW), { code: 'EAUTH' });
    const description = describeError(error);

    expect(JSON.stringify(description)).not.toContain('alice');
    expect(lastErrorOf(description)).toBe('Error:EAUTH');
  });
});
