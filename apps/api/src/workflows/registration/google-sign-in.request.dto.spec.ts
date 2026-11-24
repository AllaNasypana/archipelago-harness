import { ApiErrorException } from '../../common/api-error.js';
import { createValidationPipe } from '../../common/validation-pipe.js';
import { GoogleSignInRequestDto } from './google-sign-in.request.dto.js';

const metadata = { type: 'body', metatype: GoogleSignInRequestDto } as const;
const validate = (body: unknown) =>
  createValidationPipe().transform(body, metadata);

const VALID = {
  code: '4/0AY0e-g7-test-code',
  codeVerifier: 'v'.repeat(43),
  nonce: 'n'.repeat(22),
};

async function fieldErrorsOf(body: unknown): Promise<Record<string, string[]>> {
  const error: unknown = await validate(body).then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  const response = (error as ApiErrorException).getResponse() as {
    code: string;
    fieldErrors?: Record<string, string[]>;
  };
  expect(response.code).toBe('validation_failed');
  expect(response.fieldErrors, 'fieldErrors of the 400 body').toBeDefined();
  return response.fieldErrors!;
}

/** Fails if a field is refused only because it is unknown to the DTO (an undecorated field). */
function expectRuleCodes(codes: string[] | undefined): void {
  expect(codes?.length).toBeGreaterThan(0);
  expect(codes).not.toContain('whitelist_validation');
}

const VERIFIER_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';

describe('GoogleSignInRequestDto (AC-7, ADR-002 §2, C6)', () => {
  it('accepts a valid body and keeps every string exactly as sent (AC-7)', async () => {
    const dto = (await validate(VALID)) as GoogleSignInRequestDto;

    expect(dto).toBeInstanceOf(GoogleSignInRequestDto);
    expect(dto).toMatchObject(VALID);
  });

  describe('code', () => {
    it.each([
      ['1 unit', '1'],
      ['2048 units', 'a'.repeat(2048)],
      ['the visible ASCII range ends', '!~'],
      ['slashes and dashes of a real code', '4/0AY0e-g7_Qx'],
    ])('accepts %s (AC-7)', async (_name, code) => {
      const dto = (await validate({ ...VALID, code })) as { code: string };

      expect(dto.code).toBe(code);
    });

    it.each([
      ['empty', '', 'min_length'],
      ['2049 units', 'a'.repeat(2049), 'max_length'],
      ['containing a space', 'abc def', 'matches'],
      ['a leading space', ' abc', 'matches'],
      ['a tab', 'abc\tdef', 'matches'],
      ['non-ASCII', 'abcé', 'matches'],
      ['an emoji', 'abc😀', 'matches'],
      ['DEL', 'abc\u007f', 'matches'],
    ])('rejects a code that is %s (AC-7)', async (_name, code, rule) => {
      const fieldErrors = await fieldErrorsOf({ ...VALID, code });

      expect(Object.keys(fieldErrors)).toEqual(['code']);
      expectRuleCodes(fieldErrors.code);
      expect(fieldErrors.code).toContain(rule);
    });
  });

  describe('codeVerifier (RFC 7636 §4.1)', () => {
    it.each([
      ['43 characters', 'v'.repeat(43)],
      ['128 characters', 'v'.repeat(128)],
      ['the whole unreserved alphabet', VERIFIER_ALPHABET],
    ])('accepts %s (AC-7)', async (_name, codeVerifier) => {
      const dto = (await validate({ ...VALID, codeVerifier })) as {
        codeVerifier: string;
      };

      expect(dto.codeVerifier).toBe(codeVerifier);
    });

    it.each([
      ['42 characters', 'v'.repeat(42)],
      ['129 characters', 'v'.repeat(129)],
      ['empty', ''],
      ['a plus sign', `${'v'.repeat(42)}+`],
      ['a slash', `${'v'.repeat(42)}/`],
      ['an equals sign', `${'v'.repeat(42)}=`],
      ['a space', `${'v'.repeat(42)} `],
      ['non-ASCII', `${'v'.repeat(42)}é`],
    ])('rejects a verifier of %s (AC-7)', async (_name, codeVerifier) => {
      const fieldErrors = await fieldErrorsOf({ ...VALID, codeVerifier });

      expect(Object.keys(fieldErrors)).toEqual(['codeVerifier']);
      expectRuleCodes(fieldErrors.codeVerifier);
      expect(fieldErrors.codeVerifier).toContain('matches');
    });
  });

  describe('nonce', () => {
    it.each([
      ['22 characters', 'n'.repeat(22)],
      ['128 characters', 'n'.repeat(128)],
      ['the whole unreserved alphabet', VERIFIER_ALPHABET.padEnd(22, 'a')],
    ])('accepts %s (AC-7)', async (_name, nonce) => {
      const dto = (await validate({ ...VALID, nonce })) as { nonce: string };

      expect(dto.nonce).toBe(nonce);
    });

    it.each([
      ['21 characters', 'n'.repeat(21)],
      ['129 characters', 'n'.repeat(129)],
      ['empty', ''],
      ['a plus sign', `${'n'.repeat(21)}+`],
      ['a space', `${'n'.repeat(21)} `],
    ])('rejects a nonce of %s (AC-7)', async (_name, nonce) => {
      const fieldErrors = await fieldErrorsOf({ ...VALID, nonce });

      expect(Object.keys(fieldErrors)).toEqual(['nonce']);
      expectRuleCodes(fieldErrors.nonce);
      expect(fieldErrors.nonce).toContain('matches');
    });
  });

  describe.each(['code', 'codeVerifier', 'nonce'] as const)(
    '%s required',
    (field) => {
      it('rejects a missing value (AC-7)', async () => {
        const { [field]: _omitted, ...body } = VALID;

        const fieldErrors = await fieldErrorsOf(body);

        expect(Object.keys(fieldErrors)).toEqual([field]);
        expectRuleCodes(fieldErrors[field]);
      });

      it.each([
        ['a number', 12345],
        ['null', null],
        ['a boolean', true],
        ['an object', {}],
        ['an array', ['abc']],
      ])('rejects %s (AC-7)', async (_name, value) => {
        const fieldErrors = await fieldErrorsOf({ ...VALID, [field]: value });

        expect(Object.keys(fieldErrors)).toEqual([field]);
        expectRuleCodes(fieldErrors[field]);
      });
    },
  );

  describe('timeZone and locale never reject (REG-05, as RegisterRequestDto)', () => {
    it.each([
      ['a name', 'Europe/Kyiv'],
      ['an offset', '+02:00'],
      ['a number', 42],
      ['null', null],
      ['an object', { a: 1 }],
      ['an array', ['uk']],
      ['a boolean', false],
    ])(
      'accepts timeZone and locale that are %s (AC-7)',
      async (_name, value) => {
        const dto = (await validate({
          ...VALID,
          timeZone: value,
          locale: value,
        })) as GoogleSignInRequestDto & {
          timeZone?: unknown;
          locale?: unknown;
        };

        expect(dto).toBeInstanceOf(GoogleSignInRequestDto);
        expect(dto).toMatchObject(VALID);
        expect(dto.timeZone).toEqual(value);
        expect(dto.locale).toEqual(value);
      },
    );

    it('accepts both missing (AC-7)', async () => {
      await expect(validate(VALID)).resolves.toBeInstanceOf(
        GoogleSignInRequestDto,
      );
    });
  });

  describe('extra fields (ADR-002 §2: the BFF never sends a redirect URI)', () => {
    it.each([
      ['redirectUri', 'https://app.example.com/api/auth/google/callback'],
      ['state', 'abc'],
      ['clientId', 'x'],
    ])(
      'rejects an extra %s with whitelist_validation on that field only (AC-7)',
      async (name, value) => {
        const fieldErrors = await fieldErrorsOf({ ...VALID, [name]: value });

        expect(fieldErrors).toEqual({ [name]: ['whitelist_validation'] });
      },
    );
  });
});
